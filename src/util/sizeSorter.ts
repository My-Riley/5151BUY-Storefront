/**
 * Size sorting utility function
 * Sorts product size options in the standard order: S, M, L, XL, XXL, 3XL, 4XL, etc.
 *
 * @param a - First size option name
 * @param b - Second size option name
 * @returns Comparison result for sorting
 */
export function sortSizes(a: string, b: string): number {
    // Standard size order mapping
    const sizeOrder: { [key: string]: number } = {
        XS: 1,
        S: 2,
        M: 3,
        L: 4,
        XL: 5,
        XXL: 6,
        '2XL': 7,
        '3XL': 8,
        '4XL': 9,
        '5XL': 10,
        '6XL': 11,
    };

    // Normalize size strings (uppercase, trim)
    const normalizeSize = (size: string): string => {
        return size.toUpperCase().trim();
    };

    const normalizedA = normalizeSize(a);
    const normalizedB = normalizeSize(b);

    // Get order values
    const orderA = sizeOrder[normalizedA];
    const orderB = sizeOrder[normalizedB];

    // If both sizes are in the standard order, use that
    if (orderA !== undefined && orderB !== undefined) {
        return orderA - orderB;
    }

    // If only one is in the standard order, prioritize it
    if (orderA !== undefined) return -1;
    if (orderB !== undefined) return 1;

    // For sizes not in the standard list, try to extract numeric values
    const extractNumericSize = (size: string): number | null => {
        // Match patterns like "3XL", "4XL", "2XL", etc.
        const numericMatch = size.match(/^(\d+)XL$/i);
        if (numericMatch) {
            return parseInt(numericMatch[1], 10);
        }
        return null;
    };

    const numericA = extractNumericSize(normalizedA);
    const numericB = extractNumericSize(normalizedB);

    // If both have numeric values, compare them
    if (numericA !== null && numericB !== null) {
        return numericA - numericB;
    }

    // If only one has a numeric value, prioritize it (larger sizes come after XXL)
    if (numericA !== null) return 1;
    if (numericB !== null) return -1;

    // Fallback to alphabetical comparison for unknown sizes
    return normalizedA.localeCompare(normalizedB);
}
/**
 * Checks if an option group is a size group
 * @param groupName - The name of the option group
 * @param groupCode - The code of the option group
 * @returns true if the group is identified as a size group
 */
export function isSizeGroup(groupName: string, groupCode: string): boolean {
    const normalizedName = (groupName || '').toLowerCase();
    const normalizedCode = (groupCode || '').toLowerCase();

    const sizeKeywords = ['size', 'sizes', 'dimension', 'dimensions'];

    return sizeKeywords.some(keyword => normalizedName.includes(keyword) || normalizedCode.includes(keyword));
}
