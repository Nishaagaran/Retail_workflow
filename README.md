# Retail Workflow Application

A simple Node.js application demonstrating a retail workflow with order processing, checkout, payment, and delivery tracking.

## Modules

- **orderService.js** - Handles order placement
- **checkoutService.js** - Calculates cart totals
- **paymentService.js** - Processes payments
- **deliveryService.js** - Tracks delivery status

## Usage

```bash
npm start
```

## Note

This application contains intentional bugs for educational/testing purposes:
- Checkout service miscalculates totals (tax calculation issues)
- Payment service stores card data in plain text (security vulnerability)
- Delivery service sometimes returns wrong status (race condition)

## ⚠️ Security Warning

**DO NOT USE IN PRODUCTION** - This application stores sensitive payment information in plain text and should only be used for educational purposes.

