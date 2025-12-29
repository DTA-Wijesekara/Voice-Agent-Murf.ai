import MurfFalconClient from './murf-client.js';

class CustomerServiceAgent {
    constructor(apiKey) {
        this.murf = new MurfFalconClient(apiKey);
        this.context = [];
    }

    async handleQuery(userQuery) {
        console.log('[Agent] Processing query:', userQuery);

        // Simple query processing (in production, use GPT/Claude here)
        let response = this.generateResponse(userQuery);
        console.log('[Agent] Generated text response:', response);

        // Generate voice response using Murf Falcon
        console.log('[Agent] Calling Murf API for TTS...');
        const audio = await this.murf.streamTTS(response);
        console.log('[Agent] Received audio, size:', audio.length, 'bytes');

        return {
            text: response,
            audio: audio
        };
    }

    generateResponse(query) {
        // Simple pattern matching for demo
        const lowerQuery = query.toLowerCase();

        // Greetings
        if (lowerQuery.match(/^(hi|hello|hey|good morning|good afternoon|good evening)/)) {
            return "Hello! Welcome to our customer service. How can I assist you today?";
        }

        // Thank you
        if (lowerQuery.includes('thank')) {
            return "You're very welcome! Is there anything else I can help you with today?";
        }

        // Order Status
        if (lowerQuery.includes('order status') || lowerQuery.includes('track order') || lowerQuery.includes('where is my order')) {
            return "I'd be happy to help you track your order. Could you please provide your order number? It should be in your confirmation email.";
        }

        // Returns and Refunds
        if (lowerQuery.includes('return') && !lowerQuery.includes('policy')) {
            return "I can help you with returns. Our return policy allows returns within 30 days of purchase. Items must be unused and in original packaging. Would you like me to start a return for you?";
        }

        if (lowerQuery.includes('return policy')) {
            return "Our return policy allows returns within 30 days of purchase for a full refund. Items must be in original condition with tags attached. Shipping costs are refundable if the item is defective.";
        }

        if (lowerQuery.includes('refund')) {
            return "Refunds are typically processed within 5 to 7 business days after we receive your return. The refund will be credited to your original payment method. Is there a specific order you'd like to inquire about?";
        }

        // Shipping
        if (lowerQuery.includes('shipping') || lowerQuery.includes('delivery')) {
            return "We offer standard shipping which takes 3 to 5 business days, and express shipping for 1 to 2 day delivery. Free shipping is available on orders over $50. Would you like to know about international shipping?";
        }

        if (lowerQuery.includes('international')) {
            return "Yes, we ship internationally to over 100 countries. International shipping typically takes 7 to 14 business days. Customs fees may apply depending on your location.";
        }

        // Payment
        if (lowerQuery.includes('payment') || lowerQuery.includes('pay')) {
            return "We accept all major credit cards, PayPal, Apple Pay, and Google Pay. All transactions are secured with 256-bit encryption. Are you having trouble with a payment?";
        }

        if (lowerQuery.includes('credit card') || lowerQuery.includes('card declined')) {
            return "If your card was declined, please verify your billing address matches your card statement and ensure you have sufficient funds. You can also try a different payment method. Would you like assistance with this?";
        }

        // Product Information
        if (lowerQuery.includes('product') || lowerQuery.includes('item')) {
            return "I'd be happy to help you with product information. Could you tell me which product you're interested in, or what you're looking for?";
        }

        if (lowerQuery.includes('available') || lowerQuery.includes('in stock')) {
            return "To check product availability, I'll need the product name or SKU. You can also check our website where stock status is updated in real-time. What product are you looking for?";
        }

        if (lowerQuery.includes('size') || lowerQuery.includes('sizing')) {
            return "We have a detailed sizing guide available on each product page. I recommend measuring yourself and comparing to our size chart for the best fit. Are you looking for sizing information for a specific item?";
        }

        // Pricing and Discounts
        if (lowerQuery.includes('price') || lowerQuery.includes('cost') || lowerQuery.includes('how much')) {
            return "I can help you with pricing information. Which product would you like to know about? Also, we currently have a 20% off promotion on selected items.";
        }

        if (lowerQuery.includes('discount') || lowerQuery.includes('coupon') || lowerQuery.includes('promo')) {
            return "We have several active promotions! New customers get 15% off their first order with code WELCOME15. We also have seasonal sales. Would you like to be added to our mailing list for exclusive deals?";
        }

        // Account Issues
        if (lowerQuery.includes('account') || lowerQuery.includes('login') || lowerQuery.includes('password')) {
            return "For account issues, you can reset your password using the 'Forgot Password' link on the login page. If you're still having trouble, I can help you troubleshoot. What specific issue are you experiencing?";
        }

        if (lowerQuery.includes('email') && lowerQuery.includes('change')) {
            return "To change your email address, log into your account and go to Settings, then Profile. You'll need to verify the new email address. Would you like step-by-step instructions?";
        }

        // Cancellation
        if (lowerQuery.includes('cancel')) {
            return "I can help you cancel your order if it hasn't shipped yet. Orders can be cancelled within 2 hours of placement. After that, you'll need to refuse delivery or return it. Do you have an order number?";
        }

        // Technical Support
        if (lowerQuery.includes('not working') || lowerQuery.includes('broken') || lowerQuery.includes('defective')) {
            return "I'm sorry to hear you're having issues with your product. All our items come with a 1-year warranty. I can help you with troubleshooting or arrange a replacement. Can you describe the problem?";
        }

        if (lowerQuery.includes('warranty')) {
            return "All our products come with a 1-year manufacturer's warranty covering defects in materials and workmanship. Extended warranty options are available at checkout. Would you like more details?";
        }

        // Store and Hours
        if (lowerQuery.includes('store') || lowerQuery.includes('location')) {
            return "We have retail locations in major cities across the country. You can find the nearest store using our store locator on the website. What city are you in?";
        }

        if (lowerQuery.includes('hours') || lowerQuery.includes('open')) {
            return "Our customer service is available 24/7. Our retail stores are open Monday through Saturday from 9 AM to 9 PM, and Sunday from 10 AM to 6 PM. How else can I assist you?";
        }

        // Gift Cards
        if (lowerQuery.includes('gift card')) {
            return "We offer both physical and digital gift cards in amounts from $25 to $500. Digital gift cards are delivered instantly via email. Would you like to purchase one?";
        }

        // Contact Information
        if (lowerQuery.includes('contact') || lowerQuery.includes('phone') || lowerQuery.includes('call')) {
            return "You can reach us by phone at 1-800-555-0123, or email us at support@example.com. I'm also here to help you right now. What do you need assistance with?";
        }

        // Exchange
        if (lowerQuery.includes('exchange')) {
            return "We're happy to process exchanges! You can exchange items within 30 days for a different size, color, or product. The exchange process is free. Would you like to start an exchange?";
        }

        // Goodbye
        if (lowerQuery.match(/^(bye|goodbye|thanks bye|see you)/)) {
            return "Thank you for contacting us! Have a great day, and feel free to reach out if you need anything else.";
        }

        // Default response
        const defaultResponses = [
            "I'm here to help! Could you please provide more details about your question?",
            "I'd be happy to assist you with that. Can you tell me a bit more about what you need?",
            "That's a great question! Could you give me some more information so I can better assist you?",
            "I want to make sure I help you properly. Could you elaborate on what you're looking for?"
        ];

        return defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
    }
}

export default CustomerServiceAgent;