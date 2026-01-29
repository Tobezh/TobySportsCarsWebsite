// Claude Haiku 4.5. - Prompt 'Create jest test cases for my API'

const request = require('supertest');
const fs = require('fs').promises;
const path = require('path');
const { app, loadCars, saveCars, loadVotes, saveVotes, setCars, setVotes, setFilePaths } = require('./server');

// Use temp files for testing so production data isn't modified
const testTempDir = path.join(__dirname, '.test-temp');
const testCarsFile = path.join(testTempDir, 'test-cars.json');
const testVotesFile = path.join(testTempDir, 'test-votes.json');

describe('TobySportsCars API', () => {
  
  // Setup: create temp directory and test data files before all tests
  beforeAll(async () => {
    // Create temp directory
    try {
      await fs.mkdir(testTempDir, { recursive: true });
    } catch (err) {
      // directory may already exist
    }

    // Point server to temp files
    setFilePaths(testVotesFile, testCarsFile);
  });

  // Before each test, reset data
  beforeEach(async () => {
    const testCarsData = {
      "1": {
        carName: "BMW M3 G80",
        description: "High-performance sports sedan",
        image: "",
        year: 2021,
        horsepower: 510,
        acceleration: "3.8s",
        weight: "1625kg"
      },
      "2": {
        carName: "Porsche 911 Turbo S",
        description: "Pinnacle of 911 line",
        image: "",
        year: 2020,
        horsepower: 701,
        acceleration: "2.7s",
        weight: "1670kg"
      }
    };

    const testVotesData = {
      "1": 5,
      "2": 3
    };

    // Write test data to temp files
    await fs.writeFile(testCarsFile, JSON.stringify(testCarsData, null, 2));
    await fs.writeFile(testVotesFile, JSON.stringify(testVotesData, null, 2));

    // Load into memory
    await loadCars();
    await loadVotes();
  });

  // Cleanup: remove temp directory after all tests
  afterAll(async () => {
    try {
      await fs.rm(testTempDir, { recursive: true, force: true });
    } catch (err) {
      console.error('Error cleaning up test files:', err);
    }
  });

  // 
  // HEALTH CHECK TESTS
  //

  describe('GET /health', () => {
    test('should return 200 with ok status', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
      expect(res.body).toHaveProperty('uptime');
      expect(res.body).toHaveProperty('time');
    });
  });

  //
  // CAR ENDPOINTS TESTS
  // 

  describe('GET /cars/data', () => {
    test('should return all cars as JSON', async () => {
      const res = await request(app).get('/cars/data');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('1');
      expect(res.body).toHaveProperty('2');
    });

    test('should include car properties', async () => {
      const res = await request(app).get('/cars/data');
      const car = res.body['1'];
      expect(car.carName).toBe('BMW M3 G80');
      expect(car.horsepower).toBe(510);
      expect(car.year).toBe(2021);
    });
  });

  describe('POST /cars/add', () => {
    test('should add a new car with all fields', async () => {
      const newCar = {
        name: 'Ferrari 812',
        description: 'Front-engined V12 grand tourer',
        year: 2017,
        horsepower: 789,
        acceleration: 2.9,
        weight: 1670,
        image: ''
      };

      const res = await request(app).post('/cars/add').send(newCar);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.carId).toBe(3);

      // Verify car was actually added by fetching it
      const carsRes = await request(app).get('/cars/data');
      expect(carsRes.body['3']).toBeDefined();
      expect(carsRes.body['3'].carName).toBe('Ferrari 812');
    });

    test('should format acceleration and weight correctly', async () => {
      const newCar = {
        name: 'Lamborghini',
        description: 'Italian supercar',
        year: 2018,
        horsepower: 770,
        acceleration: 2.8,
        weight: 1575
      };

      const res = await request(app).post('/cars/add').send(newCar);
      expect(res.body.success).toBe(true);
      const carId = res.body.carId;

      // Re-fetch to verify persistence
      const carsRes = await request(app).get('/cars/data');
      expect(carsRes.body[carId].acceleration).toBe('2.8s');
      expect(carsRes.body[carId].weight).toBe('1575kg');
    });

    test('should reject request with missing fields', async () => {
      const incompleteCar = {
        name: 'Incomplete Car'
        // missing other required fields
      };

      const res = await request(app).post('/cars/add').send(incompleteCar);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Missing required fields');
    });

    test('should reject request with missing description', async () => {
      const incompleteCar = {
        name: 'Test Car',
        year: 2020,
        horsepower: 500,
        acceleration: 3.5,
        weight: 1600
      };

      const res = await request(app).post('/cars/add').send(incompleteCar);
      expect(res.body.success).toBe(false);
    });

    test('should generate sequential IDs', async () => {
      const car1 = {
        name: 'Car A',
        description: 'Test',
        year: 2020,
        horsepower: 500,
        acceleration: 3.5,
        weight: 1600
      };

      const res1 = await request(app).post('/cars/add').send(car1);
      expect(res1.body.carId).toBe(3);

      const res2 = await request(app).post('/cars/add').send(car1);
      expect(res2.body.carId).toBe(4);
    });
  });

  // 
  // VOTING ENDPOINTS TESTS
  // 

  describe('GET /votes', () => {
    test('should return vote counts for all cars', async () => {
      const res = await request(app).get('/votes');
      expect(res.status).toBe(200);
      expect(res.body['1']).toBeDefined();
      expect(res.body['1'].name).toBe('BMW M3 G80');
      expect(res.body['1'].votes).toBe(5);
    });

    test('should only include votes for existing cars', async () => {
      // Set a vote for a non-existent car
      setVotes({ "1": 5, "2": 3, "999": 10 });
      await saveVotes();

      const res = await request(app).get('/votes');
      expect(res.body['999']).toBeUndefined();
    });

    test('should return empty object if no votes', async () => {
      setVotes({});
      await saveVotes();
      
      const res = await request(app).get('/votes');
      expect(res.status).toBe(200);
      expect(Object.keys(res.body).length).toBe(0);
    });
  });

  describe('GET /votes/popular', () => {
    test('should return the most popular car', async () => {
      const res = await request(app).get('/votes/popular');
      expect(res.status).toBe(200);
      expect(res.body.carId).toBe('1');
      expect(res.body.carName).toBe('BMW M3 G80');
      expect(res.body.votes).toBe(5);
    });

    test('should return correct car when vote counts change', async () => {
      setVotes({ "1": 5, "2": 10 });
      await saveVotes();

      const res = await request(app).get('/votes/popular');
      expect(res.body.carId).toBe('2');
      expect(res.body.carName).toBe('Porsche 911 Turbo S');
      expect(res.body.votes).toBe(10);
    });

    test('should handle no votes gracefully', async () => {
      setVotes({});
      await saveVotes();

      const res = await request(app).get('/votes/popular');
      expect(res.status).toBe(200);
      expect(res.body.votes).toBe(0);
    });
  });

  describe('POST /votes', () => {
    test('should record a vote for an existing car', async () => {
      const res = await request(app).post('/votes').send({ carId: '1' });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify it was saved
      const votesRes = await request(app).get('/votes');
      expect(votesRes.body['1'].votes).toBe(6);
    });

    test('should create vote entry for car with no votes', async () => {
      setVotes({});
      await saveVotes();

      const res = await request(app).post('/votes').send({ carId: '1' });
      expect(res.body.success).toBe(true);

      const votesRes = await request(app).get('/votes');
      expect(votesRes.body['1'].votes).toBe(1);
    });

    test('should increment votes correctly on multiple submissions', async () => {
      await request(app).post('/votes').send({ carId: '2' });
      await request(app).post('/votes').send({ carId: '2' });
      await request(app).post('/votes').send({ carId: '2' });

      const votesRes = await request(app).get('/votes');
      expect(votesRes.body['2'].votes).toBe(6);
    });

    test('should handle votes for different cars', async () => {
      await request(app).post('/votes').send({ carId: '1' });
      await request(app).post('/votes').send({ carId: '2' });

      const votesRes = await request(app).get('/votes');
      expect(votesRes.body['1'].votes).toBe(6);
      expect(votesRes.body['2'].votes).toBe(4);
    });
  });

});
