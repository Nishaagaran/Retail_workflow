// Payment Service - Handles payment processing
// SECURE: Implements encryption, input validation, and secure storage practices

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PAYMENTS_FILE = path.join(__dirname, 'payments.json');

// Encryption key should be stored in environment variable in production
// For demonstration, using a placeholder - in production use: process.env.ENCRYPTION_KEY
// Key must be 32 bytes (64 hex characters) for AES-256
function getEncryptionKey() {
    if (process.env.ENCRYPTION_KEY) {
        // If provided as hex string, convert to buffer
        const keyHex = process.env.ENCRYPTION_KEY;
        if (keyHex.length === 64) {
            return Buffer.from(keyHex, 'hex');
        }
        // If provided as base64, decode it
        return Buffer.from(process.env.ENCRYPTION_KEY, 'base64');
    }
    // For demo only - generate random key (NOT for production!)
    return crypto.randomBytes(32);
}

const ENCRYPTION_KEY = getEncryptionKey();
const ALGORITHM = 'aes-256-gcm';

/**
 * Encrypts sensitive data using AES-256-GCM
 * @param {String} text - Text to encrypt
 * @returns {Object} Encrypted data object with iv, encrypted text, and auth tag
 */
function encrypt(text) {
    if (!text) return null;
    try {
        const iv = crypto.randomBytes(16);
        const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
        let encrypted = cipher.update(text, 'utf8', 'hex');
        encrypted += cipher.final('hex');
        const authTag = cipher.getAuthTag();
        return {
            iv: iv.toString('hex'),
            encrypted: encrypted,
            authTag: authTag.toString('hex')
        };
    } catch (error) {
        // In production, log to secure logging system (without exposing sensitive data)
        throw new Error('Encryption failed');
    }
}

/**
 * Masks card number for display/logging (shows only last 4 digits)
 * @param {String} cardNumber - Full card number
 * @returns {String} Masked card number (e.g., "**** **** **** 1234")
 */
function maskCardNumber(cardNumber) {
    if (!cardNumber || cardNumber.length < 4) return '****';
    const last4 = cardNumber.slice(-4);
    const masked = '*'.repeat(Math.max(0, cardNumber.length - 4));
    // Format as XXXX XXXX XXXX XXXX if 16 digits
    if (cardNumber.length === 16) {
        return `**** **** **** ${last4}`;
    }
    return `${masked}${last4}`;
}

/**
 * Validates card number using Luhn algorithm
 * @param {String} cardNumber - Card number to validate
 * @returns {Boolean} True if valid
 */
function validateLuhn(cardNumber) {
    const digits = cardNumber.replace(/\D/g, '');
    let sum = 0;
    let isEven = false;
    
    for (let i = digits.length - 1; i >= 0; i--) {
        let digit = parseInt(digits[i]);
        if (isEven) {
            digit *= 2;
            if (digit > 9) digit -= 9;
        }
        sum += digit;
        isEven = !isEven;
    }
    return sum % 10 === 0;
}

/**
 * Validates expiry date format and ensures it's in the future
 * @param {String} expiry - Expiry date in MM/YY format
 * @returns {Boolean} True if valid
 */
function validateExpiry(expiry) {
    if (!expiry || !/^\d{2}\/\d{2}$/.test(expiry)) {
        return false;
    }
    const [month, year] = expiry.split('/').map(Number);
    if (month < 1 || month > 12) return false;
    
    const now = new Date();
    const currentYear = now.getFullYear() % 100;
    const currentMonth = now.getMonth() + 1;
    const currentFullYear = now.getFullYear();
    
    // Convert 2-digit year to 4-digit year (handle Y2K - assume 20XX for years 00-99)
    const expiryFullYear = 2000 + year;
    
    // Check if expiry is in the future
    if (expiryFullYear < currentFullYear) return false;
    if (expiryFullYear === currentFullYear && month < currentMonth) return false;
    
    return true;
}

/**
 * Validates CVV format (3-4 digits)
 * @param {String} cvv - CVV to validate
 * @returns {Boolean} True if valid
 */
function validateCVV(cvv) {
    return /^\d{3,4}$/.test(cvv);
}

/**
 * Processes a payment with secure storage and validation
 * @param {String} cardNumber - Credit card number
 * @param {String} expiry - Card expiry date (MM/YY)
 * @param {String} cvv - Card CVV (used for authorization only, never stored)
 * @param {Number} amount - Payment amount
 * @returns {Object} Payment result
 */
function processPayment(cardNumber, expiry, cvv, amount) {
    // Input validation - check for missing values
    if (!cardNumber || !expiry || !cvv || amount === undefined || amount === null) {
        return {
            success: false,
            message: 'Missing payment information'
        };
    }
    
    // Sanitize card number (remove spaces, dashes)
    const sanitizedCardNumber = cardNumber.replace(/[\s-]/g, '');
    
    // Validate card number format (numeric, 13-19 digits)
    if (!/^\d{13,19}$/.test(sanitizedCardNumber)) {
        return {
            success: false,
            message: 'Invalid card number'
        };
    }
    
    // Validate card number using Luhn algorithm
    if (!validateLuhn(sanitizedCardNumber)) {
        return {
            success: false,
            message: 'Invalid card number'
        };
    }
    
    // Validate expiry date
    if (!validateExpiry(expiry)) {
        return {
            success: false,
            message: 'Invalid or expired card expiry date'
        };
    }
    
    // Validate CVV
    if (!validateCVV(cvv)) {
        return {
            success: false,
            message: 'Invalid CVV format'
        };
    }
    
    // Validate amount (check before other validations that might fail)
    if (typeof amount !== 'number' || !isFinite(amount)) {
        return {
            success: false,
            message: 'Invalid amount'
        };
    }
    
    if (amount <= 0) {
        return {
            success: false,
            message: 'Invalid amount'
        };
    }
    
    // Simulate payment processing
    const paymentId = `PAY-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // SECURE: Store only masked card number and encrypted data
    // CVV is NEVER stored (PCI DSS requirement)
    const paymentRecord = {
        paymentId: paymentId,
        cardNumberMasked: maskCardNumber(sanitizedCardNumber), // Only last 4 digits visible
        cardNumberEncrypted: encrypt(sanitizedCardNumber), // Encrypted full card number
        expiryEncrypted: encrypt(expiry), // Encrypted expiry
        // CVV is NOT stored - used only for authorization
        amount: amount,
        timestamp: new Date().toISOString(),
        status: 'completed'
    };
    
    // Read existing payments
    let payments = [];
    try {
        if (fs.existsSync(PAYMENTS_FILE)) {
            const data = fs.readFileSync(PAYMENTS_FILE, 'utf8');
            payments = JSON.parse(data);
        }
    } catch (error) {
        // Log error securely in production (without exposing sensitive data)
        return {
            success: false,
            message: 'Payment storage error'
        };
    }
    
    payments.push(paymentRecord);
    
    // Write with secure file permissions (read/write for owner only)
    try {
        fs.writeFileSync(PAYMENTS_FILE, JSON.stringify(payments, null, 2), { mode: 0o600 });
    } catch (error) {
        return {
            success: false,
            message: 'Payment storage error'
        };
    }
    
    return {
        success: true,
        paymentId: paymentId,
        message: 'Payment processed successfully'
    };
}

/**
 * Masks sensitive data in logs (utility for future logging)
 * @param {Object} data - Data object that may contain sensitive fields
 * @returns {Object} Data with sensitive fields masked
 */
function maskSensitiveLogData(data) {
    const masked = { ...data };
    if (masked.cardNumber) {
        masked.cardNumber = maskCardNumber(masked.cardNumber);
    }
    if (masked.cvv) {
        masked.cvv = '***'; // Never log CVV
    }
    if (masked.expiry) {
        masked.expiry = '**/**'; // Mask expiry in logs
    }
    return masked;
}

module.exports = {
    processPayment,
    maskCardNumber,
    maskSensitiveLogData,
    validateLuhn,
    validateExpiry,
    validateCVV
};

