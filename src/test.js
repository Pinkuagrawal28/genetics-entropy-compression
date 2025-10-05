/**
 * Test Suite for Entropy-Genetic Compression
 */

const EntropyGeneticCompressor = require('./compressor');
const EntropyCalculator = require('./entropy');

class TestRunner {
    constructor() {
        this.tests = [];
        this.passed = 0;
        this.failed = 0;
    }

    test(name, fn) {
        this.tests.push({ name, fn });
    }

    async run() {
        console.log('🧪 Running Entropy-Genetic Compression Tests\n');

        for (const test of this.tests) {
            try {
                console.log(`Testing: ${test.name}`);
                await test.fn();
                console.log(`✅ PASSED: ${test.name}\n`);
                this.passed++;
            } catch (error) {
                console.log(`❌ FAILED: ${test.name}`);
                console.log(`   Error: ${error.message}\n`);
                this.failed++;
            }
        }

        console.log(`\n📊 Test Results: ${this.passed} passed, ${this.failed} failed`);
        return { passed: this.passed, failed: this.failed };
    }

    assert(condition, message) {
        if (!condition) {
            throw new Error(message || 'Assertion failed');
        }
    }

    assertEqual(actual, expected, message) {
        if (actual !== expected) {
            throw new Error(message || `Expected ${expected}, got ${actual}`);
        }
    }

    assertAlmostEqual(actual, expected, tolerance = 0.001, message) {
        if (Math.abs(actual - expected) > tolerance) {
            throw new Error(message || `Expected ${expected} ± ${tolerance}, got ${actual}`);
        }
    }
}

// Create test runner
const runner = new TestRunner();

// Test entropy calculations
runner.test('Shannon Entropy Calculation', () => {
    const data = 'AAAABBBB';
    const entropy = EntropyCalculator.calculateEntropy(data);
    
    // Expected: -0.5 * log2(0.5) - 0.5 * log2(0.5) = 1.0
    runner.assertAlmostEqual(entropy, 1.0, 0.01, 'Entropy should be 1.0 for equal distribution');
});

runner.test('Entropy of Uniform Data', () => {
    const data = 'A'.repeat(100);
    const entropy = EntropyCalculator.calculateEntropy(data);
    
    runner.assertAlmostEqual(entropy, 0.0, 0.01, 'Entropy should be 0 for uniform data');
});

runner.test('Conditional Entropy Calculation', () => {
    const data = 'ABABABAB';
    const conditionalEntropy = EntropyCalculator.calculateConditionalEntropy(data, 1);
    
    runner.assert(conditionalEntropy >= 0, 'Conditional entropy should be non-negative');
    runner.assert(conditionalEntropy <= 8, 'Conditional entropy should be reasonable');
});

runner.test('Pattern Finding', () => {
    const data = 'Hello World! Hello World! Hello World!';
    const patterns = EntropyCalculator.findInformationRichPatterns(Buffer.from(data), 3);
    
    runner.assert(patterns.length > 0, 'Should find patterns in repetitive data');
    runner.assert(patterns[0].count > 1, 'Top pattern should repeat multiple times');
});

runner.test('Compression Potential Analysis', () => {
    const data = 'Test data with some patterns. Test data with patterns.';
    const analysis = EntropyCalculator.analyzeCompressionPotential(Buffer.from(data));
    
    runner.assert(analysis.entropy > 0, 'Entropy should be positive');
    runner.assert(analysis.maxCompressionRatio >= 1, 'Max compression ratio should be >= 1');
    runner.assert(analysis.originalSize > 0, 'Original size should be positive');
});

runner.test('Basic Compression and Decompression', async () => {
    const testData = 'Hello World! '.repeat(10) + 'Test pattern. '.repeat(5);
    const compressor = new EntropyGeneticCompressor({
        generations: 5,
        populationSize: 10,
        verbose: false
    });

    // Compress
    const compressed = compressor.compress(testData);
    
    runner.assert(compressed.data.length > 0, 'Compressed data should not be empty');
    runner.assert(compressed.compressionRatio >= 0.5, 'Should achieve some compression');

    // Decompress
    const decompressed = compressor.decompress(compressed.data);
    
    runner.assertEqual(decompressed.toString(), testData, 'Decompressed data should match original');
});

runner.test('Compression of Different Data Types', async () => {
    const testCases = [
        'Simple text',
        'Repeated pattern! '.repeat(20),
        JSON.stringify({ users: Array.from({ length: 10 }, (_, i) => ({ id: i, name: `User${i}` })) }),
        'Random text: ' + Array.from({ length: 100 }, () => String.fromCharCode(65 + Math.random() * 26)).join('')
    ];

    const compressor = new EntropyGeneticCompressor({
        generations: 3,
        populationSize: 5,
        verbose: false
    });

    for (const [index, testData] of testCases.entries()) {
        const compressed = compressor.compress(testData);
        const decompressed = compressor.decompress(compressed.data);
        
        runner.assertEqual(decompressed.toString(), testData, `Test case ${index + 1} should decompress correctly`);
        runner.assert(compressed.compressionRatio > 0, `Test case ${index + 1} should have positive compression ratio`);
    }
});

runner.test('Metadata Packaging', () => {
    const compressor = new EntropyGeneticCompressor();
    const testData = 'Test data for metadata';
    
    // Create mock solution and entropy analysis
    const mockSolution = {
        dictionary: new Map([['test', 256]]),
        patterns: [{ pattern: 'test', count: 3, information: 2.5 }],
        compressionRatio: 1.5
    };
    
    const mockEntropy = {
        entropy: 4.2,
        maxCompressionRatio: 2.1
    };

    const metadata = compressor.createMetadata(mockSolution, mockEntropy);
    
    runner.assert(metadata.version, 'Metadata should have version');
    runner.assert(metadata.algorithm, 'Metadata should have algorithm name');
    runner.assertEqual(metadata.dictionarySize, 1, 'Dictionary size should match');
    runner.assertAlmostEqual(metadata.originalEntropy, 4.2, 0.01, 'Original entropy should be preserved');
});

runner.test('Error Handling', () => {
    const compressor = new EntropyGeneticCompressor();
    
    // Test with invalid compressed data
    try {
        const invalidData = Buffer.from('invalid data');
        compressor.decompress(invalidData);
        runner.assert(false, 'Should throw error for invalid data');
    } catch (error) {
        runner.assert(error.message.includes('Invalid'), 'Should throw meaningful error message');
    }
});

runner.test('Genetic Algorithm Evolution', async () => {
    const testData = 'Pattern A! Pattern B! Pattern A! Pattern B! Pattern A!';
    const compressor = new EntropyGeneticCompressor({
        generations: 10,
        populationSize: 5,
        verbose: false
    });

    let generationCount = 0;
    const compressed = compressor.compress(testData, (gen, totalGen, best) => {
        generationCount++;
        runner.assert(best.fitness > 0, 'Fitness should be positive');
        runner.assert(best.compressionRatio > 0, 'Compression ratio should be positive');
    });

    runner.assert(generationCount > 0, 'Progress callback should be called');
    runner.assert(compressed.compressionRatio > 0, 'Should achieve compression');
});

runner.test('Analysis Method', () => {
    const testData = 'Hello World! Hello World! Testing analysis.';
    const compressor = new EntropyGeneticCompressor();
    
    const analysis = compressor.analyze(testData);
    
    runner.assert(analysis.size > 0, 'Size should be positive');
    runner.assert(analysis.entropy > 0, 'Entropy should be positive');
    runner.assert(analysis.topPatterns, 'Should have top patterns');
    runner.assert(analysis.compressionPotential, 'Should have compression potential assessment');
});

// Performance test
runner.test('Performance Benchmark', async () => {
    const largeData = 'Performance test data! '.repeat(100);
    const compressor = new EntropyGeneticCompressor({
        generations: 5,
        populationSize: 10,
        verbose: false
    });

    const startTime = Date.now();
    const compressed = compressor.compress(largeData);
    const compressionTime = Date.now() - startTime;

    const decompStartTime = Date.now();
    const decompressed = compressor.decompress(compressed.data);
    const decompressionTime = Date.now() - decompStartTime;

    runner.assert(compressionTime < 30000, 'Compression should complete within 30 seconds');
    runner.assert(decompressionTime < 1000, 'Decompression should be fast');
    runner.assertEqual(decompressed.toString(), largeData, 'Performance test should preserve data');
    
    console.log(`   Performance: Compression=${compressionTime}ms, Decompression=${decompressionTime}ms`);
});

// Run all tests
async function runTests() {
    const results = await runner.run();
    
    if (results.failed > 0) {
        process.exit(1);
    } else {
        console.log('🎉 All tests passed!');
    }
}

// Export for use in other modules
module.exports = { TestRunner, runTests };

// Run tests if called directly
if (require.main === module) {
    runTests().catch(console.error);
}