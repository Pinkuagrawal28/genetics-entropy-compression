#!/usr/bin/env node

/**
 * Main entry point for Entropy-Genetic Compression
 */

const EntropyGeneticCompressor = require('./compressor');
const EntropyCalculator = require('./entropy');

// Example usage and demonstration
function demonstrateCompression() {
    console.log('🧬 Entropy-Genetic Compression Demonstration\n');

    // Sample text with patterns
    const sampleText = `
Hello World! This is a sample text for compression testing.
Hello World! This pattern repeats multiple times in the text.
The genetic algorithm will find the most efficient patterns.
Hello World! Compression efficiency depends on data entropy.
Pattern recognition is key to effective compression algorithms.
Hello World! Information theory guides our optimization process.
Genetic algorithms evolve solutions through natural selection.
Hello World! Each generation improves compression performance.
`.trim();

    console.log('📊 Sample Data Analysis:');
    console.log(`Original text length: ${sampleText.length} characters`);
    
    // Create compressor instance
    const compressor = new EntropyGeneticCompressor({
        generations: 30,
        populationSize: 20,
        verbose: true
    });

    // Analyze the data
    console.log('\n🔍 Performing entropy analysis...');
    const analysis = compressor.analyze(sampleText);
    
    console.log(`Shannon Entropy: ${analysis.entropy.toFixed(3)} bits/byte`);
    console.log(`Conditional Entropy: ${analysis.conditionalEntropy.toFixed(3)} bits/byte`);
    console.log(`Compression Potential: ${analysis.compressionPotential}`);
    console.log(`Max Theoretical Compression: ${analysis.maxCompressionRatio.toFixed(2)}x`);

    // Compress the data
    console.log('\n🗜️  Starting genetic compression...');
    const startTime = Date.now();
    
    const result = compressor.compress(sampleText, (gen, totalGen, best) => {
        if (gen % 5 === 0) {
            console.log(`  Generation ${gen}/${totalGen}: Best ratio = ${best.compressionRatio.toFixed(3)}x`);
        }
    });

    const compressionTime = Date.now() - startTime;

    console.log('\n✅ Compression Results:');
    console.log(`Original size: ${sampleText.length} bytes`);
    console.log(`Compressed size: ${result.compressedSize} bytes`);
    console.log(`Compression ratio: ${result.compressionRatio.toFixed(3)}x`);
    console.log(`Space saved: ${(result.spaceSaved * 100).toFixed(1)}%`);
    console.log(`Processing time: ${compressionTime}ms`);

    // Test decompression
    console.log('\n🔄 Testing decompression...');
    const decompressed = compressor.decompress(result.data);
    const isValid = decompressed.toString() === sampleText;
    
    console.log(`Decompression: ${isValid ? '✅ SUCCESS' : '❌ FAILED'}`);
    
    if (!isValid) {
        console.log('Original length:', sampleText.length);
        console.log('Decompressed length:', decompressed.length);
    }

    return {
        original: sampleText,
        compressed: result,
        decompressed: decompressed.toString(),
        valid: isValid,
        performance: {
            compressionTime,
            compressionRatio: result.compressionRatio,
            spaceSaved: result.spaceSaved
        }
    };
}

// CLI argument handling
function main() {
    const args = process.argv.slice(2);
    
    if (args.length === 0 || args[0] === 'demo') {
        // Run demonstration
        demonstrateCompression();
    } else if (args[0] === 'help' || args[0] === '--help' || args[0] === '-h') {
        console.log(`
🧬 Entropy-Genetic Compression Tool

Usage:
  node src/index.js [command]

Commands:
  demo              Run compression demonstration
  help              Show this help message

Scripts:
  npm start         Run demonstration
  npm run compress  Use CLI compression tool
  npm run web       Start web interface
  npm run test      Run tests

Examples:
  npm start
  npm run web
  node src/cli.js compress input.txt
  node src/cli.js analyze input.txt

For more information, visit the project documentation.
        `);
    } else {
        console.log(`Unknown command: ${args[0]}`);
        console.log('Use "help" for available commands.');
    }
}

// Export for use as module
module.exports = {
    EntropyGeneticCompressor,
    EntropyCalculator,
    demonstrateCompression
};

// Run if called directly
if (require.main === module) {
    main();
}