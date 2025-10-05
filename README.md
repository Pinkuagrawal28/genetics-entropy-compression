# 🧬 Entropy-Genetic Compression

An advanced compression system that combines **information theory** and **genetic algorithms** to achieve efficient data compression through entropy-aware pattern optimization.

## 🌟 Features

- **Shannon Entropy Analysis**: Calculate theoretical compression limits
- **Genetic Algorithm Optimization**: Evolve optimal compression dictionaries  
- **Information-Rich Pattern Detection**: Find patterns with highest compression value
- **Conditional Entropy Calculation**: Context-aware compression analysis
- **Web Interface**: Interactive visualization of compression process
- **CLI Tools**: Command-line compression and analysis utilities
- **Multiple Input Formats**: Text, JSON, binary data support

## 🔬 How It Works

### Information Theory Foundation

The system uses Shannon's information theory to:
1. Calculate data entropy: `H(X) = -Σ p(x) * log₂(p(x))`
2. Identify theoretical compression limits
3. Find information-rich patterns for maximum compression efficiency
4. Use conditional entropy for context-aware optimization

### Genetic Algorithm Optimization

The genetic algorithm evolves compression solutions by:
1. **Population**: Generate compression dictionaries with different pattern sets
2. **Fitness**: Evaluate compression ratio and entropy reduction
3. **Selection**: Choose best-performing dictionaries using tournament selection
4. **Crossover**: Combine successful dictionary patterns
5. **Mutation**: Introduce pattern variations for exploration
6. **Evolution**: Iterate to find optimal compression strategies

## 🚀 Installation

```bash
# Clone or download the project
cd entropy-genetic-compression

# Install dependencies
npm install

# Run tests
npm test
```

## 📋 Usage

### Web Interface

Start the interactive web interface:

```bash
npm run web
# Opens http://localhost:3000
```

Features:
- Real-time entropy analysis
- Genetic algorithm visualization
- Compression evolution tracking
- Sample data for testing

### Command Line Interface

#### Compress Files
```bash
# Basic compression
npm run compress input.txt

# Advanced options
node src/cli.js compress input.txt -o compressed.egc -g 100 -p 50 -v

Options:
  -o, --output <file>     Output file path
  -g, --generations <n>   Number of generations (default: 50)
  -p, --population <n>    Population size (default: 30)
  -m, --mutation <rate>   Mutation rate (default: 0.02)
  -v, --verbose          Verbose output
```

#### Decompress Files
```bash
npm run decompress compressed.egc

# With custom output
node src/cli.js decompress compressed.egc -o output.txt
```

#### Analyze Files
```bash
# Entropy and pattern analysis
node src/cli.js analyze input.txt

# Detailed analysis with verbose output
node src/cli.js analyze input.txt -v
```

#### Benchmark Performance
```bash
# Run compression benchmarks
node src/cli.js benchmark

# Custom test directory
node src/cli.js benchmark -d ./my-test-files
```

### Programmatic API

```javascript
const EntropyGeneticCompressor = require('./src/compressor');

// Create compressor instance
const compressor = new EntropyGeneticCompressor({
  generations: 50,
  populationSize: 30,
  mutationRate: 0.02,
  verbose: true
});

// Analyze data
const analysis = compressor.analyze('Your data here');
console.log(`Entropy: ${analysis.entropy.toFixed(3)} bits/byte`);
console.log(`Max compression: ${analysis.maxCompressionRatio.toFixed(2)}x`);

// Compress data
const compressed = compressor.compress('Your data here', (gen, total, best) => {
  console.log(`Generation ${gen}/${total}: ${best.compressionRatio.toFixed(3)}x`);
});

console.log(`Compressed: ${compressed.compressionRatio.toFixed(3)}x`);
console.log(`Space saved: ${(compressed.spaceSaved * 100).toFixed(1)}%`);

// Decompress data
const decompressed = compressor.decompress(compressed.data);
console.log('Decompression successful:', decompressed.toString());
```

## 📊 Technical Details

### Entropy Calculations

#### Shannon Entropy
Measures average information content per symbol:
```
H(X) = -Σ p(x) * log₂(p(x))
```

#### Conditional Entropy  
Context-dependent information content:
```
H(Y|X) = -ΣΣ p(x,y) * log₂(p(y|x))
```

### Genetic Algorithm Parameters

| Parameter | Default | Description |
|-----------|---------|-------------|
| Population Size | 30 | Number of compression dictionaries per generation |
| Generations | 50 | Number of evolution iterations |
| Mutation Rate | 0.02 | Probability of random dictionary changes |
| Crossover Rate | 0.8 | Probability of combining parent dictionaries |
| Elite Size | 5 | Number of best solutions preserved each generation |

### Pattern Detection

The system identifies valuable patterns by analyzing:
- **Frequency**: How often patterns appear
- **Information Content**: `-log₂(probability)` bits per pattern
- **Compression Value**: Potential space savings from pattern replacement
- **Context Sensitivity**: Conditional probabilities for better predictions

### File Format

Compressed files use the `.egc` format with structure:
```
[Magic: EGAC][Metadata Length][Metadata JSON][Compressed Data]
```

Metadata includes:
- Algorithm version and parameters
- Compression dictionary
- Pattern statistics
- Original entropy measurements

## 🧪 Testing

Run the comprehensive test suite:

```bash
npm test
```

Tests cover:
- Entropy calculation accuracy
- Pattern detection algorithms
- Compression/decompression integrity
- Genetic algorithm evolution
- Performance benchmarks
- Error handling

## 📈 Performance

### Compression Effectiveness

The algorithm performs best on:
- **Text with repeated patterns** (2-10x compression)
- **Structured data (JSON, XML)** (1.5-5x compression) 
- **Log files with common formats** (3-8x compression)

Less effective on:
- **Random or encrypted data** (1.0-1.2x compression)
- **Already compressed files** (may expand slightly)

### Speed Characteristics

- **Compression**: O(n × g × p) where n=data size, g=generations, p=population
- **Decompression**: O(n) linear with compressed size
- **Analysis**: O(n²) for pattern detection

Typical performance:
- Small files (<1KB): <1 second
- Medium files (1-100KB): 1-30 seconds  
- Large files (>100KB): 30+ seconds

## 🔧 Configuration

### Algorithm Tuning

For different data types, adjust parameters:

**Text files**:
```javascript
{
  generations: 50,
  populationSize: 30,
  mutationRate: 0.02
}
```

**Structured data**:
```javascript
{
  generations: 30, 
  populationSize: 40,
  mutationRate: 0.01
}
```

**Fast compression**:
```javascript
{
  generations: 10,
  populationSize: 15,
  mutationRate: 0.05
}
```

### Memory Usage

Memory consumption scales with:
- Population size × dictionary size
- Input data size
- Pattern detection depth

For large files, reduce population size or use streaming compression.

## 📚 Examples

### Example 1: Text Compression

```javascript
const text = `
Hello World! This text has repeating patterns.
Hello World! The genetic algorithm will optimize compression.
Hello World! Information theory guides the process.
`.trim();

const compressor = new EntropyGeneticCompressor();
const result = compressor.compress(text);

console.log(`Original: ${text.length} bytes`);
console.log(`Compressed: ${result.compressedSize} bytes`);
console.log(`Ratio: ${result.compressionRatio.toFixed(2)}x`);
// Output: ~3-5x compression ratio
```

### Example 2: JSON Compression

```javascript
const jsonData = {
  users: Array.from({length: 100}, (_, i) => ({
    id: i,
    name: `User${i}`,
    email: `user${i}@example.com`,
    role: i % 3 === 0 ? 'admin' : 'user'
  }))
};

const jsonString = JSON.stringify(jsonData);
const compressed = compressor.compress(jsonString);
// Typical: 2-4x compression on structured JSON
```

### Example 3: Real-time Analysis

```javascript
const compressor = new EntropyGeneticCompressor({ verbose: true });

// Monitor compression evolution
const result = compressor.compress(data, (gen, total, best) => {
  const progress = (gen / total * 100).toFixed(1);
  console.log(`${progress}% - Fitness: ${best.fitness.toFixed(3)}`);
});
```

## 🤝 Contributing

Contributions welcome! Areas for improvement:

- **Algorithm Enhancements**: Better fitness functions, hybrid approaches
- **Performance Optimization**: Parallel processing, streaming compression
- **Format Support**: Binary file handling, multimedia compression
- **Visualization**: Enhanced web interface, real-time charts
- **Benchmarking**: Comparison with standard algorithms

## 📄 License

MIT License - see LICENSE file for details.

## 🔗 References

- Shannon, C.E. "A Mathematical Theory of Communication" (1948)
- Goldberg, D.E. "Genetic Algorithms in Search, Optimization, and Machine Learning" (1989)  
- Cover, T.M. & Thomas, J.A. "Elements of Information Theory" (2006)

## 📞 Support

For questions or issues:
1. Check the test suite for usage examples
2. Run `node src/cli.js help` for CLI reference
3. Use the web interface for interactive experimentation
4. Review the source code comments for implementation details

---

*Built with ❤️ for exploring the intersection of information theory and evolutionary algorithms*