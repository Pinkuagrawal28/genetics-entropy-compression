/**
 * Genetic Algorithm for Entropy-Aware Compression
 */

const EntropyCalculator = require('./entropy');

class GeneticCompressionAlgorithm {
    constructor(options = {}) {
        this.populationSize = options.populationSize || 50;
        this.generations = options.generations || 100;
        this.mutationRate = options.mutationRate || 0.01;
        this.crossoverRate = options.crossoverRate || 0.8;
        this.eliteSize = options.eliteSize || 5;
        this.maxDictionarySize = options.maxDictionarySize || 256;
    }

    /**
     * Create initial population of compression dictionaries
     * @param {Buffer} data - Input data to analyze
     * @returns {Array} - Population of individuals
     */
    createInitialPopulation(data) {
        const population = [];
        
        // Find patterns with different lengths for better coverage
        const patterns2 = EntropyCalculator.findInformationRichPatterns(data, 2);
        const patterns3 = EntropyCalculator.findInformationRichPatterns(data, 3);
        const patterns4 = EntropyCalculator.findInformationRichPatterns(data, 4);
        
        const allPatterns = [...patterns2, ...patterns3, ...patterns4]
            .filter(p => p.savings > 0)
            .sort((a, b) => b.savings - a.savings);
        
        for (let i = 0; i < this.populationSize; i++) {
            const individual = this.createRandomIndividual(data, allPatterns);
            population.push(individual);
        }
        
        return population;
    }

    /**
     * Create a random individual (compression dictionary)
     * @param {Buffer} data - Original data
     * @param {Array} patterns - Pre-computed patterns
     * @returns {Object} - Individual with dictionary and metadata
     */
    createRandomIndividual(data, patterns) {
        const dictionary = new Map();
        const dictionarySize = Math.min(Math.floor(Math.random() * 50) + 10, patterns.length);
        
        // Select patterns with bias towards high-savings ones
        const selectedPatterns = [];
        const sortedPatterns = [...patterns].sort((a, b) => b.savings - a.savings);
        
        for (let i = 0; i < dictionarySize; i++) {
            let pattern;
            if (Math.random() < 0.8 && i < sortedPatterns.length) {
                // Bias towards high-value patterns
                pattern = sortedPatterns[i];
            } else {
                // Random selection
                const randomIndex = Math.floor(Math.random() * patterns.length);
                pattern = patterns[randomIndex];
            }
            
            if (pattern && pattern.count > 1 && !selectedPatterns.some(p => p.pattern === pattern.pattern)) {
                selectedPatterns.push(pattern);
            }
        }

        // Build dictionary with pattern replacements
        selectedPatterns.forEach((pattern, index) => {
            const code = index + 256; // Use codes above byte range
            dictionary.set(pattern.pattern, code);
        });

        return {
            dictionary: dictionary,
            patterns: selectedPatterns,
            fitness: 0,
            compressedSize: 0,
            compressionRatio: 1.0
        };
    }

    /**
     * Evaluate fitness of an individual
     * @param {Object} individual - Individual to evaluate
     * @param {Buffer} data - Original data
     * @returns {number} - Fitness score (higher is better)
     */
    evaluateFitness(individual, data) {
        const compressed = this.compressWithDictionary(data, individual.dictionary);
        const originalSize = data.length;
        const compressedSize = compressed.length;
        
        // Calculate compression ratio
        const compressionRatio = originalSize / compressedSize;
        
        // Fitness considers both compression ratio and entropy reduction
        const entropyReduction = EntropyCalculator.calculateEntropy(data) - 
                               EntropyCalculator.calculateEntropy(compressed);
        
        individual.compressedSize = compressedSize;
        individual.compressionRatio = compressionRatio;
        individual.fitness = compressionRatio * (1 + entropyReduction * 0.1);
        
        return individual.fitness;
    }

    /**
     * Compress data using a dictionary
     * @param {Buffer} data - Original data
     * @param {Map} dictionary - Compression dictionary
     * @returns {Buffer} - Compressed data
     */
    compressWithDictionary(data, dictionary) {
        let compressed = [];
        let i = 0;
        
        // Sort patterns by length (longer first for greedy matching)
        const sortedPatterns = Array.from(dictionary.keys())
            .sort((a, b) => Buffer.from(b, 'hex').length - Buffer.from(a, 'hex').length);
        
        while (i < data.length) {
            let matched = false;
            
            // Try to match patterns starting with longest
            for (const patternHex of sortedPatterns) {
                const pattern = Buffer.from(patternHex, 'hex');
                const len = pattern.length;
                
                if (i + len <= data.length) {
                    const dataSlice = data.slice(i, i + len);
                    if (Buffer.compare(pattern, dataSlice) === 0) {
                        // Found a match
                        const code = dictionary.get(patternHex);
                        
                        // Use multi-byte encoding for dictionary references
                        compressed.push(255); // Escape code
                        compressed.push((code >> 8) & 0xFF);
                        compressed.push(code & 0xFF);
                        
                        i += len;
                        matched = true;
                        break;
                    }
                }
            }
            
            if (!matched) {
                // No pattern matched, copy original byte
                if (data[i] === 255) {
                    // Escape the escape code
                    compressed.push(255);
                    compressed.push(0);
                    compressed.push(255);
                } else {
                    compressed.push(data[i]);
                }
                i++;
            }
        }
        
        return Buffer.from(compressed);
    }

    /**
     * Select parents for breeding using tournament selection
     * @param {Array} population - Current population
     * @returns {Array} - Selected parents
     */
    selectParents(population) {
        const tournamentSize = 3;
        const parents = [];
        
        for (let i = 0; i < population.length; i++) {
            const tournament = [];
            for (let j = 0; j < tournamentSize; j++) {
                tournament.push(population[Math.floor(Math.random() * population.length)]);
            }
            
            tournament.sort((a, b) => b.fitness - a.fitness);
            parents.push(tournament[0]);
        }
        
        return parents;
    }

    /**
     * Crossover two parents to create offspring
     * @param {Object} parent1 - First parent
     * @param {Object} parent2 - Second parent
     * @returns {Object} - Offspring individual
     */
    crossover(parent1, parent2) {
        if (Math.random() > this.crossoverRate) {
            return Math.random() < 0.5 ? parent1 : parent2;
        }

        const offspring = {
            dictionary: new Map(),
            patterns: [],
            fitness: 0,
            compressedSize: 0,
            compressionRatio: 1.0
        };

        // Combine dictionaries from both parents
        const allPatterns = [...parent1.patterns, ...parent2.patterns];
        const uniquePatterns = new Map();
        
        allPatterns.forEach(pattern => {
            uniquePatterns.set(pattern.pattern, pattern);
        });

        // Select best patterns up to dictionary size limit
        const sortedPatterns = Array.from(uniquePatterns.values())
            .sort((a, b) => b.savings - a.savings)
            .slice(0, this.maxDictionarySize);

        sortedPatterns.forEach((pattern, index) => {
            offspring.dictionary.set(pattern.pattern, index + 256);
            offspring.patterns.push(pattern);
        });

        return offspring;
    }

    /**
     * Mutate an individual
     * @param {Object} individual - Individual to mutate
     * @param {Array} allPatterns - All available patterns
     * @returns {Object} - Mutated individual
     */
    mutate(individual, allPatterns) {
        if (Math.random() > this.mutationRate) {
            return individual;
        }

        // Random mutation: add, remove, or replace a pattern
        const mutationType = Math.random();
        
        if (mutationType < 0.33 && individual.patterns.length > 1) {
            // Remove a random pattern
            const removeIndex = Math.floor(Math.random() * individual.patterns.length);
            individual.patterns.splice(removeIndex, 1);
        } else if (mutationType < 0.66 && individual.patterns.length < this.maxDictionarySize) {
            // Add a random pattern
            const randomPattern = allPatterns[Math.floor(Math.random() * allPatterns.length)];
            if (!individual.patterns.some(p => p.pattern === randomPattern.pattern)) {
                individual.patterns.push(randomPattern);
            }
        } else if (individual.patterns.length > 0) {
            // Replace a random pattern
            const replaceIndex = Math.floor(Math.random() * individual.patterns.length);
            const randomPattern = allPatterns[Math.floor(Math.random() * allPatterns.length)];
            individual.patterns[replaceIndex] = randomPattern;
        }

        // Rebuild dictionary
        individual.dictionary.clear();
        individual.patterns.forEach((pattern, index) => {
            individual.dictionary.set(pattern.pattern, index + 256);
        });

        return individual;
    }

    /**
     * Run the genetic algorithm to evolve optimal compression
     * @param {Buffer} data - Data to compress
     * @param {Function} progressCallback - Optional progress callback
     * @returns {Object} - Best compression solution found
     */
    evolve(data, progressCallback = null) {
        console.log('Initializing genetic algorithm for compression optimization...');
        
        // Get comprehensive pattern analysis
        const patterns2 = EntropyCalculator.findInformationRichPatterns(data, 2);
        const patterns3 = EntropyCalculator.findInformationRichPatterns(data, 3);
        const patterns4 = EntropyCalculator.findInformationRichPatterns(data, 4);
        
        const allPatterns = [...patterns2, ...patterns3, ...patterns4]
            .filter(p => p.savings > 0)
            .sort((a, b) => b.savings - a.savings);
            
        let population = this.createInitialPopulation(data);
        
        // Evaluate initial population
        population.forEach(individual => this.evaluateFitness(individual, data));
        population.sort((a, b) => b.fitness - a.fitness);
        
        let bestEver = JSON.parse(JSON.stringify(population[0]));
        bestEver.dictionary = new Map(population[0].dictionary);
        let generation = 0;
        
        console.log(`Initial best compression ratio: ${population[0].compressionRatio.toFixed(3)}`);

        while (generation < this.generations) {
            // Selection
            const parents = this.selectParents(population);
            const newPopulation = [];
            
            // Elitism: keep best individuals
            for (let i = 0; i < this.eliteSize; i++) {
                const elite = JSON.parse(JSON.stringify(population[i]));
                elite.dictionary = new Map(population[i].dictionary);
                newPopulation.push(elite);
            }
            
            // Generate offspring
            while (newPopulation.length < this.populationSize) {
                const parent1 = parents[Math.floor(Math.random() * parents.length)];
                const parent2 = parents[Math.floor(Math.random() * parents.length)];
                
                let offspring = this.crossover(parent1, parent2);
                offspring = this.mutate(offspring, allPatterns);
                
                newPopulation.push(offspring);
            }
            
            // Evaluate new population
            newPopulation.forEach(individual => this.evaluateFitness(individual, data));
            newPopulation.sort((a, b) => b.fitness - a.fitness);
            
            if (newPopulation[0].fitness > bestEver.fitness) {
                bestEver = JSON.parse(JSON.stringify(newPopulation[0]));
                bestEver.dictionary = new Map(newPopulation[0].dictionary);
            }
            
            population = newPopulation;
            generation++;
            
            if (progressCallback) {
                progressCallback(generation, this.generations, bestEver);
            }
            
            if (generation % 10 === 0) {
                console.log(`Generation ${generation}: Best ratio = ${bestEver.compressionRatio.toFixed(3)}`);
            }
        }
        
        console.log(`Evolution complete. Best compression ratio: ${bestEver.compressionRatio.toFixed(3)}`);
        return bestEver;
    }
}

module.exports = GeneticCompressionAlgorithm;