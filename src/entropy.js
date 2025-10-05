/**
 * Entropy Calculation and Information Theory Utilities
 */

class EntropyCalculator {
    /**
     * Calculate Shannon entropy of data
     * @param {Buffer|string} data - Input data
     * @returns {number} - Entropy in bits
     */
    static calculateEntropy(data) {
        if (typeof data === 'string') {
            data = Buffer.from(data);
        }

        const frequency = new Map();
        let total = data.length;

        // Count frequency of each byte
        for (let i = 0; i < data.length; i++) {
            const byte = data[i];
            frequency.set(byte, (frequency.get(byte) || 0) + 1);
        }

        // Calculate entropy using Shannon's formula: H(X) = -Σ p(x) * log2(p(x))
        let entropy = 0;
        for (let [byte, count] of frequency) {
            const probability = count / total;
            if (probability > 0) {
                entropy -= probability * Math.log2(probability);
            }
        }

        return entropy;
    }

    /**
     * Calculate conditional entropy H(Y|X)
     * @param {Buffer} data - Input data
     * @param {number} contextSize - Size of context window
     * @returns {number} - Conditional entropy
     */
    static calculateConditionalEntropy(data, contextSize = 1) {
        if (data.length <= contextSize) return 0;

        const contextMap = new Map();
        
        for (let i = contextSize; i < data.length; i++) {
            const context = data.slice(i - contextSize, i);
            const next = data[i];
            const contextKey = context.toString('hex');
            
            if (!contextMap.has(contextKey)) {
                contextMap.set(contextKey, new Map());
            }
            
            const nextMap = contextMap.get(contextKey);
            nextMap.set(next, (nextMap.get(next) || 0) + 1);
        }

        let totalEntropy = 0;
        let totalCount = 0;

        for (let [context, nextMap] of contextMap) {
            let contextTotal = 0;
            for (let count of nextMap.values()) {
                contextTotal += count;
            }
            
            let contextEntropy = 0;
            for (let [next, count] of nextMap) {
                const probability = count / contextTotal;
                if (probability > 0) {
                    contextEntropy -= probability * Math.log2(probability);
                }
            }
            
            totalEntropy += contextEntropy * contextTotal;
            totalCount += contextTotal;
        }

        return totalCount > 0 ? totalEntropy / totalCount : 0;
    }

    /**
     * Estimate theoretical compression limit
     * @param {Buffer} data - Input data
     * @returns {Object} - Analysis results
     */
    static analyzeCompressionPotential(data) {
        const entropy = this.calculateEntropy(data);
        const conditionalEntropy = this.calculateConditionalEntropy(data, 2);
        
        const originalSize = data.length * 8; // bits
        const theoreticalMinSize = data.length * entropy; // bits
        const conditionalMinSize = data.length * conditionalEntropy; // bits
        
        return {
            originalSize: originalSize,
            entropy: entropy,
            conditionalEntropy: conditionalEntropy,
            theoreticalMinSize: theoreticalMinSize,
            conditionalMinSize: conditionalMinSize,
            maxCompressionRatio: originalSize / theoreticalMinSize,
            conditionalCompressionRatio: originalSize / conditionalMinSize
        };
    }

    /**
     * Calculate information content of specific patterns
     * @param {Buffer} data - Input data
     * @param {number} patternLength - Length of patterns to analyze
     * @returns {Array} - Patterns sorted by information content
     */
    static findInformationRichPatterns(data, patternLength = 3) {
        const patterns = new Map();
        
        // Find patterns of various lengths for better compression
        for (let len = 2; len <= Math.min(8, patternLength + 2); len++) {
            for (let i = 0; i <= data.length - len; i++) {
                const pattern = data.slice(i, i + len);
                const key = pattern.toString('hex');
                
                if (!patterns.has(key)) {
                    patterns.set(key, { count: 0, length: len, bytes: pattern });
                }
                patterns.get(key).count++;
            }
        }

        const total = data.length;
        const results = [];

        for (let [patternHex, info] of patterns) {
            if (info.count > 1) { // Only consider patterns that repeat
                const probability = info.count / total;
                const information = -Math.log2(probability);
                const originalBytes = info.length * info.count;
                const compressedBytes = 3 * info.count; // 3 bytes per dictionary reference
                const savings = Math.max(0, originalBytes - compressedBytes - info.length); // Subtract pattern storage cost
                
                results.push({
                    pattern: patternHex,
                    count: info.count,
                    length: info.length,
                    probability: probability,
                    information: information,
                    savings: savings
                });
            }
        }

        return results.sort((a, b) => b.savings - a.savings);
    }
}

module.exports = EntropyCalculator;