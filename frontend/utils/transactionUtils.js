export const normalizeMerchantName = (raw) => {
    if (!raw) return "Unknown";
    let name = raw.toUpperCase();

    // 1. Remove common banking prefixes/suffixes
    const noise = ['UPI', 'POS', 'NEFT', 'IMPS', 'RTGS', 'ATM', 'BIL', 'INB', 'ACH', 'MMT', 'MBK', 'IPS', 'REV-UPI'];
    noise.forEach(n => {
        if (name.startsWith(n)) name = name.replace(n, '');
    });

    // 2. Remove numeric sequences (Ref IDs like 123456789, or short 4+ digits)
    name = name.replace(/\b\d{4,}\b/g, '');

    // 3. Remove Special Chars and Noise words
    name = name.replace(/[\-\/:\*]/g, ' '); // Replace delimiters with space
    name = name.replace(/\b(TRANSFER|PAYMENT|TO|FROM|REF|NO|PVT|LTD)\b/g, '');

    // 4. Tokenize and take first meaningful word(s)
    const words = name.split(/\s+/).filter(w => w.length > 2 && isNaN(w)); // Ignore short words and pure numbers

    if (words.length === 0) return "Unknown";

    // If first word is generic like "PAYTM" or "GPAY", take next one too if exists
    if ((words[0] === 'PAYTM' || words[0] === 'GPAY' || words[0] === 'PHONEPE') && words.length > 1) {
        return words[1];
    }

    return words.slice(0, 2).join(' '); // Return first 2 words max
};

export const predictCategory = (merchantName) => {
    if (!merchantName) return 'Uncategorized';
    const name = merchantName.toUpperCase();

    // Keyword Mappings
    const keywords = {
        'Food': ['ZOMATO', 'SWIGGY', 'DOMINOS', 'KFC', 'BURGER', 'PIZZA', 'RESTAURANT', 'CAFE', 'COFFEE', 'STARBUCKS', 'MCDONALDS', 'FOOD'],
        'Transport': ['UBER', 'OLA', 'RAPIDO', 'METRO', 'LYFT', 'RAIL', 'IRCTC', 'PETROL', 'FUEL', 'SHELL', 'IO', 'BP'],
        'Shopping': ['AMAZON', 'FLIPKART', 'MYNTRA', 'AJIO', 'RELIANCE', 'MART', 'MALL', 'SHOP', 'STORE', 'IKEA', 'DECATHLON'],
        'Groceries': ['BLINKIT', 'ZEPTO', 'BIGBASKET', 'DMART', 'GROCERS', 'SUPERMARKET', 'FRESH'],
        'Utilities': ['BESCOM', 'WATER', 'GAS', 'ELECTRICITY', 'POWER', 'BROADBAND', 'AIRTEL', 'JIO', 'VI', 'BSNL'],
        'Entertainment': ['NETFLIX', 'SPOTIFY', 'PRIME', 'CINEMA', 'MOVIE', 'THEATRE', 'BOOKMYSHOW', 'PLAYSTATION', 'STEAM', 'GAME'],
        'Health': ['PHARMACY', 'HOSPITAL', 'CLINIC', 'DOCTOR', 'MED', 'HEALTH', 'APOLLO', '1MG'],
        'Invest': ['ZERODHA', 'GROWW', 'UPSTOX', 'SIP', 'MUTUAL', 'FUND', 'STOCKS'],
        'Bill': ['CRED', 'CARD', 'LOAN', 'EMI', 'INSURANCE', 'LIC', 'POLICY']
    };

    for (const [category, words] of Object.entries(keywords)) {
        if (words.some(k => name.includes(k))) {
            return category;
        }
    }

    return 'Uncategorized';
};
