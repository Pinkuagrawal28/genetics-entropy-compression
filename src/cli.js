#!/usr/bin/env node

/**
 * CLI Interface for Entropy-Genetic Compression
 */

const { program } = require('commander');
const fs = require('fs');
const path = require('path');
const EntropyGeneticCompressor = require('./compressor');

program
  .name('entropy-genetic-compression')
  .description('Entropy-aware genetic algorithm based compression system')
  .version('1.0.0');

program
  .command('compress')
  .description('Compress a file using entropy-genetic algorithm')
  .argument('<input>', 'input file path')
  .option('-o, --output <output>', 'output file path')
  .option('-g, --generations <number>', 'number of generations', '50')
  .option('-p, --population <number>', 'population size', '30')
  .option('-m, --mutation <number>', 'mutation rate', '0.02')
  .option('-v, --verbose', 'verbose output')
  .action(async (input, options) => {
    try {
      console.log(`Compressing file: ${input}`);
      
      if (!fs.existsSync(input)) {
        console.error(`Error: Input file '${input}' does not exist.`);
        process.exit(1);
      }

      const inputData = fs.readFileSync(input);
      const outputPath = options.output || input + '.egc';

      const compressor = new EntropyGeneticCompressor({
        generations: parseInt(options.generations),
        populationSize: parseInt(options.population),
        mutationRate: parseFloat(options.mutation),
        verbose: options.verbose
      });

      console.log('Starting compression...');
      const startTime = Date.now();

      let lastProgress = 0;
      const result = compressor.compress(inputData, (gen, totalGen, best) => {
        const progress = Math.floor((gen / totalGen) * 100);
        if (progress > lastProgress + 10) {
          console.log(`Progress: ${progress}% (Generation ${gen}/${totalGen})`);
          lastProgress = progress;
        }
      });

      const endTime = Date.now();
      const duration = (endTime - startTime) / 1000;

      fs.writeFileSync(outputPath, result.data);

      console.log('\n=== Compression Complete ===');
      console.log(`Input size: ${inputData.length} bytes`);
      console.log(`Output size: ${result.compressedSize} bytes`);
      console.log(`Compression ratio: ${result.compressionRatio.toFixed(3)}x`);
      console.log(`Space saved: ${(result.spaceSaved * 100).toFixed(1)}%`);
      console.log(`Processing time: ${duration.toFixed(2)} seconds`);
      console.log(`Output file: ${outputPath}`);

    } catch (error) {
      console.error(`Compression failed: ${error.message}`);
      process.exit(1);
    }
  });

program
  .command('decompress')
  .description('Decompress a file compressed with entropy-genetic algorithm')
  .argument('<input>', 'compressed file path')
  .option('-o, --output <output>', 'output file path')
  .option('-v, --verbose', 'verbose output')
  .action(async (input, options) => {
    try {
      console.log(`Decompressing file: ${input}`);
      
      if (!fs.existsSync(input)) {
        console.error(`Error: Input file '${input}' does not exist.`);
        process.exit(1);
      }

      const compressedData = fs.readFileSync(input);
      const outputPath = options.output || input.replace(/\.egc$/, '.decompressed');

      const compressor = new EntropyGeneticCompressor({
        verbose: options.verbose
      });

      console.log('Starting decompression...');
      const startTime = Date.now();

      const decompressed = compressor.decompress(compressedData);

      const endTime = Date.now();
      const duration = (endTime - startTime) / 1000;

      fs.writeFileSync(outputPath, decompressed);

      console.log('\n=== Decompression Complete ===');
      console.log(`Compressed size: ${compressedData.length} bytes`);
      console.log(`Decompressed size: ${decompressed.length} bytes`);
      console.log(`Processing time: ${duration.toFixed(2)} seconds`);
      console.log(`Output file: ${outputPath}`);

    } catch (error) {
      console.error(`Decompression failed: ${error.message}`);
      process.exit(1);
    }
  });

program
  .command('analyze')
  .description('Analyze a file for compression potential')
  .argument('<input>', 'input file path')
  .option('-v, --verbose', 'verbose output')
  .action(async (input, options) => {
    try {
      console.log(`Analyzing file: ${input}`);
      
      if (!fs.existsSync(input)) {
        console.error(`Error: Input file '${input}' does not exist.`);
        process.exit(1);
      }

      const inputData = fs.readFileSync(input);
      const compressor = new EntropyGeneticCompressor({ verbose: options.verbose });

      console.log('Performing entropy analysis...');
      const analysis = compressor.analyze(inputData);

      console.log('\n=== File Analysis ===');
      console.log(`File size: ${analysis.size} bytes`);
      console.log(`Shannon entropy: ${analysis.entropy.toFixed(3)} bits/byte`);
      console.log(`Conditional entropy: ${analysis.conditionalEntropy.toFixed(3)} bits/byte`);
      console.log(`Theoretical min size: ${Math.floor(analysis.theoreticalMinSize / 8)} bytes`);
      console.log(`Max compression ratio: ${analysis.maxCompressionRatio.toFixed(2)}x`);
      console.log(`Compression potential: ${analysis.compressionPotential}`);
      console.log(`Unique patterns found: ${analysis.totalUniquePatterns}`);
      
      console.log('\n=== Top Information-Rich Patterns ===');
      analysis.topPatterns.forEach((pattern, index) => {
        console.log(`${index + 1}. Pattern: ${pattern.pattern.substring(0, 16)}... (Count: ${pattern.count}, Info: ${pattern.information.toFixed(2)} bits)`);
      });

    } catch (error) {
      console.error(`Analysis failed: ${error.message}`);
      process.exit(1);
    }
  });

program
  .command('benchmark')
  .description('Run compression benchmarks on test files')
  .option('-d, --directory <dir>', 'test files directory', './test-files')
  .action(async (options) => {
    try {
      const testDir = options.directory;
      
      if (!fs.existsSync(testDir)) {
        console.log(`Creating test directory: ${testDir}`);
        fs.mkdirSync(testDir, { recursive: true });
        
        // Create sample test files
        createSampleTestFiles(testDir);
      }

      const files = fs.readdirSync(testDir).filter(f => !f.endsWith('.egc'));
      
      if (files.length === 0) {
        console.log('No test files found. Creating sample files...');
        createSampleTestFiles(testDir);
        files.push(...fs.readdirSync(testDir).filter(f => !f.endsWith('.egc')));
      }

      console.log('\n=== Compression Benchmark ===');
      
      for (const file of files) {
        const filePath = path.join(testDir, file);
        const inputData = fs.readFileSync(filePath);
        
        console.log(`\nTesting file: ${file} (${inputData.length} bytes)`);
        
        const compressor = new EntropyGeneticCompressor({
          generations: 20,
          populationSize: 20,
          verbose: false
        });

        const startTime = Date.now();
        const result = compressor.compress(inputData);
        const endTime = Date.now();

        const compressionTime = (endTime - startTime) / 1000;
        
        console.log(`  Compression ratio: ${result.compressionRatio.toFixed(3)}x`);
        console.log(`  Space saved: ${(result.spaceSaved * 100).toFixed(1)}%`);
        console.log(`  Processing time: ${compressionTime.toFixed(2)}s`);
        
        // Test decompression
        const decompressed = compressor.decompress(result.data);
        const isValid = Buffer.compare(inputData, decompressed) === 0;
        console.log(`  Decompression: ${isValid ? 'SUCCESS' : 'FAILED'}`);
      }

    } catch (error) {
      console.error(`Benchmark failed: ${error.message}`);
      process.exit(1);
    }
  });

function createSampleTestFiles(dir) {
  // Text file with repetitive patterns
  const textContent = 'Hello World! '.repeat(100) + 'This is a test file with some patterns. '.repeat(50);
  fs.writeFileSync(path.join(dir, 'text-sample.txt'), textContent);

  // Binary file with patterns
  const binaryData = Buffer.alloc(1000);
  for (let i = 0; i < binaryData.length; i++) {
    binaryData[i] = (i % 10) + (Math.floor(i / 100) % 5) * 10;
  }
  fs.writeFileSync(path.join(dir, 'binary-sample.bin'), binaryData);

  // JSON file
  const jsonData = {
    users: Array.from({ length: 50 }, (_, i) => ({
      id: i,
      name: `User${i}`,
      email: `user${i}@example.com`,
      active: i % 2 === 0
    }))
  };
  fs.writeFileSync(path.join(dir, 'json-sample.json'), JSON.stringify(jsonData, null, 2));

  console.log('Sample test files created.');
}

program.parse();