/**
 * Web Server for Entropy-Genetic Compression Visualization
 */

const express = require('express');
const path = require('path');
const EntropyGeneticCompressor = require('./compressor');
const EntropyCalculator = require('./entropy');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.static('public'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

// API endpoint for analyzing text
app.post('/api/analyze', (req, res) => {
    try {
        const { text } = req.body;
        
        if (!text) {
            return res.status(400).json({ error: 'Text is required' });
        }

        const data = Buffer.from(text);
        const compressor = new EntropyGeneticCompressor();
        const analysis = compressor.analyze(data);

        // Additional detailed analysis for web interface
        const entropy = EntropyCalculator.calculateEntropy(data);
        const conditionalEntropy = EntropyCalculator.calculateConditionalEntropy(data, 2);
        const patterns = EntropyCalculator.findInformationRichPatterns(data, 3);

        res.json({
            success: true,
            analysis: {
                ...analysis,
                detailedEntropy: {
                    shannon: entropy,
                    conditional: conditionalEntropy
                },
                patternAnalysis: patterns.slice(0, 20).map(p => ({
                    pattern: p.pattern,
                    count: p.count,
                    probability: p.probability,
                    information: p.information,
                    savings: p.savings
                }))
            }
        });
    } catch (error) {
        console.error('Analysis error:', error);
        res.status(500).json({ error: error.message });
    }
});

// API endpoint for compression
app.post('/api/compress', (req, res) => {
    try {
        const { text, options = {} } = req.body;
        
        if (!text) {
            return res.status(400).json({ error: 'Text is required' });
        }

        const data = Buffer.from(text);
        const compressor = new EntropyGeneticCompressor({
            generations: options.generations || 30,
            populationSize: options.populationSize || 20,
            mutationRate: options.mutationRate || 0.02,
            verbose: false
        });

        const progressData = [];
        const result = compressor.compress(data, (gen, totalGen, best) => {
            progressData.push({
                generation: gen,
                fitness: best.fitness,
                compressionRatio: best.compressionRatio,
                compressedSize: best.compressedSize
            });
        });

        res.json({
            success: true,
            result: {
                originalSize: data.length,
                compressedSize: result.compressedSize,
                compressionRatio: result.compressionRatio,
                spaceSaved: result.spaceSaved,
                metadata: result.metadata,
                progress: progressData
            }
        });
    } catch (error) {
        console.error('Compression error:', error);
        res.status(500).json({ error: error.message });
    }
});

// API endpoint for getting sample data
app.get('/api/samples', (req, res) => {
    const samples = [
        {
            name: 'Repetitive Text',
            description: 'Text with many repeated patterns',
            content: 'Hello World! '.repeat(50) + 'This is a test. '.repeat(30) + 'Compression works! '.repeat(20)
        },
        {
            name: 'JSON Data',
            description: 'Structured data with predictable patterns',
            content: JSON.stringify({
                users: Array.from({ length: 20 }, (_, i) => ({
                    id: i,
                    name: `User${i}`,
                    email: `user${i}@example.com`,
                    role: i % 3 === 0 ? 'admin' : 'user',
                    active: i % 2 === 0
                }))
            }, null, 2)
        },
        {
            name: 'Random Text',
            description: 'Less compressible random-like data',
            content: Array.from({ length: 500 }, () => 
                String.fromCharCode(Math.floor(Math.random() * 95) + 32)
            ).join('')
        },
        {
            name: 'Log Data',
            description: 'Log-like data with timestamps and repeated patterns',
            content: Array.from({ length: 30 }, (_, i) => {
                const timestamp = new Date(Date.now() - i * 60000).toISOString();
                const level = ['INFO', 'WARN', 'ERROR'][i % 3];
                const message = ['User login successful', 'Database connection established', 'Request processed'][i % 3];
                return `${timestamp} [${level}] ${message}`;
            }).join('\n')
        }
    ];

    res.json({ success: true, samples });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Entropy-Genetic Compression Web Interface`);
    console.log(`📊 Server running at http://localhost:${PORT}`);
    console.log(`🧬 Ready for compression experiments!`);
});

module.exports = app;