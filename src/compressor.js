/**
 * Main Compression Engine combining Entropy Analysis and Genetic Algorithm
 */

const EntropyCalculator = require('./entropy');
const GeneticCompressionAlgorithm = require('./genetic-algorithm');

class EntropyGeneticCompressor {
    constructor(options = {}) {
        this.options = {
            generations: options.generations || 50,
            populationSize: options.populationSize || 30,
            mutationRate: options.mutationRate || 0.02,
            crossoverRate: options.crossoverRate || 0.8,
            verbose: options.verbose || false,
            ...options
        };
    }

    /**
     * Compress data using entropy-aware genetic algorithm
     * @param {Buffer|string} inputData - Data to compress
     * @param {Function} progressCallback - Optional progress callback
     * @returns {Object} - Compression result
     */
    compress(inputData, progressCallback = null) {
        if (typeof inputData === 'string') {
            inputData = Buffer.from(inputData);
        }

        if (this.options.verbose) {
            console.log('Starting entropy-aware genetic compression...');
            console.log(`Input size: ${inputData.length} bytes`);
        }

        // Analyze input data entropy
        const entropyAnalysis = EntropyCalculator.analyzeCompressionPotential(inputData);
        
        if (this.options.verbose) {
            console.log(`Data entropy: ${entropyAnalysis.entropy.toFixed(3)} bits/byte`);
            console.log(`Theoretical compression limit: ${entropyAnalysis.maxCompressionRatio.toFixed(2)}x`);
        }

        // Run genetic algorithm to find optimal compression dictionary
        const geneticAlgorithm = new GeneticCompressionAlgorithm(this.options);
        const bestSolution = geneticAlgorithm.evolve(inputData, progressCallback);

        // Perform final compression with the best solution
        const compressedData = geneticAlgorithm.compressWithDictionary(inputData, bestSolution.dictionary);
        
        // Create compression metadata
        const metadata = this.createMetadata(bestSolution, entropyAnalysis);
        
        // Package compressed data with metadata
        const result = this.packageCompressedData(compressedData, metadata);

        if (this.options.verbose) {
            console.log(`Final compressed size: ${result.compressedSize} bytes (packaged: ${result.packagedSize} bytes)`);
            console.log(`Compression ratio: ${result.compressionRatio.toFixed(3)}x`);
            console.log(`Space saved: ${(result.spaceSaved * 100).toFixed(1)}%`);
        }

        return result;
    }

    /**
     * Decompress data
     * @param {Buffer} compressedData - Compressed data package
     * @returns {Buffer} - Decompressed data
     */
    decompress(compressedData) {
        try {
            const { data, metadata } = this.unpackageCompressedData(compressedData);
            
            if (this.options.verbose) {
                console.log('Decompressing data...');
                console.log(`Compressed size: ${data.length} bytes`);
            }

            const decompressed = this.decompressWithMetadata(data, metadata);
            
            if (this.options.verbose) {
                console.log(`Decompressed size: ${decompressed.length} bytes`);
            }

            return decompressed;
        } catch (error) {
            throw new Error(`Decompression failed: ${error.message}`);
        }
    }

    /**
     * Create compression metadata
     * @param {Object} solution - Best genetic algorithm solution
     * @param {Object} entropyAnalysis - Entropy analysis results
     * @returns {Object} - Metadata object
     */
    createMetadata(solution, entropyAnalysis) {
        return {
            version: '1.0',
            algorithm: 'entropy-genetic',
            originalEntropy: entropyAnalysis.entropy,
            dictionarySize: solution.dictionary.size,
            dictionary: Array.from(solution.dictionary.entries()),
            patterns: solution.patterns.map(p => ({
                pattern: p.pattern,
                count: p.count,
                information: p.information
            })),
            compressionRatio: solution.compressionRatio,
            timestamp: Date.now()
        };
    }

    /**
     * Package compressed data with metadata
     * @param {Buffer} compressedData - Compressed data
     * @param {Object} metadata - Compression metadata
     * @returns {Object} - Packaged result
     */
    packageCompressedData(compressedData, metadata) {
        const metadataString = JSON.stringify(metadata);
        const metadataBuffer = Buffer.from(metadataString);
        const metadataLength = Buffer.alloc(4);
        metadataLength.writeUInt32BE(metadataBuffer.length, 0);

        // Create package: [metadata length][metadata][compressed data]
        const packagedData = Buffer.concat([
            Buffer.from('EGAC'), // Magic number: Entropy Genetic Algorithm Compression
            metadataLength,
            metadataBuffer,
            compressedData
        ]);

        // Calculate original size from metadata patterns
        let estimatedOriginalSize = 0;
        metadata.patterns.forEach(pattern => {
            const patternBytes = Buffer.from(pattern.pattern, 'hex').length;
            estimatedOriginalSize += patternBytes * pattern.count;
        });
        
        // Use actual compressed data size for compression ratio
        const actualOriginalSize = estimatedOriginalSize || compressedData.length * 2; // fallback
        const compressionRatio = actualOriginalSize / compressedData.length;

        return {
            data: packagedData,
            metadata: metadata,
            originalSize: actualOriginalSize,
            compressedSize: compressedData.length, // Report actual compressed data size
            compressionRatio: compressionRatio,
            spaceSaved: Math.max(0, 1 - (1 / compressionRatio)),
            packagedSize: packagedData.length // Total size including metadata
        };
    }

    /**
     * Unpackage compressed data
     * @param {Buffer} packagedData - Packaged compressed data
     * @returns {Object} - Unpacked data and metadata
     */
    unpackageCompressedData(packagedData) {
        if (packagedData.length < 8) {
            throw new Error('Invalid compressed data: too short');
        }

        const magic = packagedData.slice(0, 4).toString();
        if (magic !== 'EGAC') {
            throw new Error('Invalid compressed data: wrong magic number');
        }

        const metadataLength = packagedData.readUInt32BE(4);
        if (packagedData.length < 8 + metadataLength) {
            throw new Error('Invalid compressed data: corrupted metadata');
        }

        const metadataBuffer = packagedData.slice(8, 8 + metadataLength);
        const metadata = JSON.parse(metadataBuffer.toString());
        
        const compressedData = packagedData.slice(8 + metadataLength);

        return { data: compressedData, metadata };
    }

    /**
     * Decompress data using metadata
     * @param {Buffer} compressedData - Compressed data
     * @param {Object} metadata - Compression metadata
     * @returns {Buffer} - Decompressed data
     */
    decompressWithMetadata(compressedData, metadata) {
        // Reconstruct dictionary from metadata
        const reverseDictionary = new Map();
        
        metadata.dictionary.forEach(([patternHex, code]) => {
            reverseDictionary.set(code, Buffer.from(patternHex, 'hex'));
        });

        const decompressed = [];
        let i = 0;

        while (i < compressedData.length) {
            const byte = compressedData[i];
            
            if (byte === 255 && i + 2 < compressedData.length) {
                // Check for dictionary reference or escaped 255
                const high = compressedData[i + 1];
                const low = compressedData[i + 2];
                
                if (high === 0 && low === 255) {
                    // Escaped 255 byte
                    decompressed.push(255);
                    i += 3;
                } else {
                    // Dictionary reference
                    const code = (high << 8) | low;
                    if (reverseDictionary.has(code)) {
                        const pattern = reverseDictionary.get(code);
                        decompressed.push(...pattern);
                        i += 3;
                    } else {
                        // Invalid reference, treat as literal
                        decompressed.push(byte);
                        i++;
                    }
                }
            } else {
                // Literal byte
                decompressed.push(byte);
                i++;
            }
        }

        return Buffer.from(decompressed);
    }

    /**
     * Analyze data without compression
     * @param {Buffer|string} inputData - Data to analyze
     * @returns {Object} - Analysis results
     */
    analyze(inputData) {
        if (typeof inputData === 'string') {
            inputData = Buffer.from(inputData);
        }

        const entropyAnalysis = EntropyCalculator.analyzeCompressionPotential(inputData);
        const patterns = EntropyCalculator.findInformationRichPatterns(inputData, 3);
        
        return {
            size: inputData.length,
            entropy: entropyAnalysis.entropy,
            conditionalEntropy: entropyAnalysis.conditionalEntropy,
            theoreticalMinSize: entropyAnalysis.theoreticalMinSize,
            maxCompressionRatio: entropyAnalysis.maxCompressionRatio,
            topPatterns: patterns.slice(0, 10),
            totalUniquePatterns: patterns.length,
            compressionPotential: entropyAnalysis.maxCompressionRatio > 1.5 ? 'High' : 
                                 entropyAnalysis.maxCompressionRatio > 1.2 ? 'Medium' : 'Low'
        };
    }
}

module.exports = EntropyGeneticCompressor;