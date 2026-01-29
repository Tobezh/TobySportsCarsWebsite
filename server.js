// Requirements
const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const app = express()

// Middleware
app.use(express.static('client'))
app.use(express.json())

// File paths (configurable for testing)
let votesFilePath = path.join(__dirname, 'votes.json');
let carsFilePath = path.join(__dirname, 'cars.json');

// Data storage
let votes = {}; // stores vote data, dynamically loaded from votes.json
let cars = {}; // stores car data dynamically loaded from cars.json

// 
// FILE MANAGEMENT FUNCTIONS
// 

async function loadCars() {
    try {
        const data = await fs.readFile(carsFilePath, 'utf8');
        cars = JSON.parse(data);
    } catch (error) {
        console.error('Error loading cars:', error);
    }
}

async function saveCars() {
    try {
        await fs.writeFile(carsFilePath, JSON.stringify(cars, null, 2));
    } catch (error) {
        console.error('Error saving cars:', error);
    }
}

async function loadVotes() {
    try {
        const data = await fs.readFile(votesFilePath, 'utf8');
        votes = JSON.parse(data);
    } catch (error) {
        console.error('Error loading votes:', error);
        votes = {};
    }
}

async function saveVotes() {
    try {
        await fs.writeFile(votesFilePath, JSON.stringify(votes, null, 2));
    } catch (error) {
        console.error('Error saving votes:', error);
    }
}

// 
// CAR ENDPOINTS
// 

app.get('/cars/data', async function(req, resp) {
    try {
        const carData = await fs.readFile(carsFilePath, 'utf8');
        resp.json(JSON.parse(carData));
    } catch (error) {
        console.error('Error loading car data:', error);
    }
});

app.post('/cars/add', async function(req, resp) {
    try {
        
        const { name, description, year, horsepower, acceleration, weight, image } = req.body;
        
        // Validate input
        if (!name || !description || !year || !horsepower || !acceleration || !weight) {
            return resp.json({ success: false, message: 'Missing required fields' });
        }
        
        // Generates new ID (next available number)
        const newId = Math.max(...Object.keys(cars).map(Number), 0) + 1;
        
        // Add new car to cars object
        cars[newId] = {
            carName: name,
            description: description,
            image: image || '',
            year: parseInt(year),
            horsepower: parseInt(horsepower),
            acceleration: parseFloat(acceleration) + 's',
            weight: weight + 'kg'
        };
        
        await saveCars();
        
        resp.json({ success: true, message: 'Car added successfully', carId: newId });
    } catch (error) {
        console.error('Error adding car:', error);
        resp.json({ success: false, message: 'Error adding car' });
    }
});

// 
// VOTING ENDPOINTS
// 

app.get('/votes', function(req, resp) {
    const voteData = {}
    for (const [carId, voteCount] of Object.entries(votes)) {
        // Only include votes for cars that still exist
        if (cars[carId]) {
            voteData[carId] = {
                name: cars[carId].carName,
                votes: voteCount
            }
        }
    }
    resp.json(voteData)
})

app.get('/votes/popular', function(req, resp) {
    let maxVotes = 0
    let popularCar = null

    for (const [carId, voteCount] of Object.entries(votes)) {
        // Only count votes for cars that still exist
        if (cars[carId] && voteCount > maxVotes) {
            maxVotes = voteCount
            popularCar = carId
        }
    }

    resp.json({
        carId: popularCar,
        carName: cars[popularCar]?.carName || 'Unknown Car',
        votes: maxVotes
    })
})

app.post('/votes', async function(req, resp) {
    const carId = req.body.carId
    
    // Initialize vote count if car doesn't exist in votes
    if (!votes[carId]) {
        votes[carId] = 0;
    }
    
    votes[carId]++
    await saveVotes();
    resp.json({ success: true, message: 'Vote recorded' })
})

// Health check endpoint for client monitoring
app.get('/health', function(req, resp) {
    resp.json({ ok: true, uptime: process.uptime(), time: new Date().toISOString() })
})

// 
// SERVER STARTUP
// 

// Export app and functions for testing 
// Claude Haiku 4.5. Prompt - 'Create jest test cases for my API'
module.exports = { 
  app, 
  loadCars, 
  saveCars, 
  loadVotes, 
  saveVotes, 
  getCars: () => cars, 
  getVotes: () => votes, 
  setCars: (c) => { cars = c; }, 
  setVotes: (v) => { votes = v; },
  setFilePaths: (votes_path, cars_path) => { votesFilePath = votes_path; carsFilePath = cars_path; }
};

// Only start server if this file is run directly (not imported for testing)
if (require.main === module) {
    app.listen(8090, async () => {
        await loadVotes();
        await loadCars();
        console.log('Server running at http://localhost:8090')
    })
}