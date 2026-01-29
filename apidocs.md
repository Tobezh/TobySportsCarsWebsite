# TobySportsCars API Documentation

### Health Check

#### GET `/health`

Returns the current server status.

```json
{
  "ok": true,
  "uptime": 1234.56,
  "time": "2026-01-25T14:30:00.000Z"
}
```

---

### Cars

#### GET `/cars/data`

Retrieve all cars in the collection.

```json
{
  "1": {
    "carName": "BMW M3 G80",
    "description": "High-performance sports sedan...",
    "image": "../Images/BMW-M3.webp",
    "year": 2021,
    "horsepower": 510,
    "acceleration": "3.8s",
    "weight": "1625kg"
  }
}
```

#### POST `/cars/add`

Add a new car to the collection.

**Request:**
```json
{
  "name": "Ferrari 812",
  "description": "Front-engined V12 grand tourer",
  "year": 2017,
  "horsepower": 789,
  "acceleration": 2.9,
  "weight": 1670,
  "image": "https://example.com/ferrari.jpg"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Car added successfully",
  "carId": 6
}
```

---

### Voting

#### GET `/votes`

Retrieve current vote counts for all cars.

```json
{
  "1": {
    "name": "BMW M3 G80",
    "votes": 8
  },
  "2": {
    "name": "Porsche 911 Turbo S",
    "votes": 2
  }
}
```

#### GET `/votes/popular`

Get the most popular car.

```json
{
  "carId": "1",
  "carName": "BMW M3 G80",
  "votes": 8
}
```

#### POST `/votes`

Record a vote for a car.

**Request:**
```json
{
  "carId": "1"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Vote recorded"
}
```

---

## Data Storage

The API automatically persists data to JSON files:
- `cars.json` - Car collection data
- `votes.json` - Vote counts

Data is loaded on server startup and saved after each modification.

---

## Error Handling

The API returns JSON responses for all requests. Errors are included in the response body with a `success: false` flag:

```json
{
  "success": false,
  "message": "Missing required fields"
}
```



