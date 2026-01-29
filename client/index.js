// 
// PAGE INITIALIZATION
// 

document.addEventListener('DOMContentLoaded', async function() {
    await loadCarData();
    await loadCarDescriptions();
    await loadVoteOptions();
    await loadVotes();
    await loadVoteResults();

    // Add event listeners for navbar links (Enable User to seemlessly get to each section) 
    // Claude Haiku 4.5. - Prompt 'Can you make my navbar smoothly go to each section' 
    document.querySelectorAll('.navbar a[data-section]').forEach(link => {
        link.addEventListener('click', function(event) {
            event.preventDefault();
            const sectionId = this.getAttribute('data-section');
            scrollToSection(sectionId);
        });
    });
});

// Vote form event listener (using event delegation so it works before DOM loads)
document.addEventListener('submit', async function (event) {
    if (event.target.id === 'voteForm') {
        event.preventDefault();
        const selectedCarId = document.getElementById('CarVote').value;

        // Validate that a car was selected
        if (selectedCarId === 'Open this select menu') {
            showToast('Please select a Car', 'danger')
            return;
        }

        try {
            const response = await fetch('/votes', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ carId: selectedCarId })
            });

            const data = await response.json();

            if (data.success) {
                // disables form elements once correctly submitted so same user cannot vote more than once
                document.getElementById('CarVote').disabled = true;
                document.getElementById('VoteButton').disabled = true;
                showToast('Thank You for Submitting Your Vote', 'warning')
                
                await loadVoteResults();
            }
        } catch (error) {
            console.error('Error sending vote:', error);
            showToast('Failed to submit your vote. Please try again.', 'danger');
        }
    }
});

// 
// CAR MANAGEMENT
// 

document.addEventListener('submit', async function(event) { //Submitting the Add Car Form (using event delegation)
    if (event.target.id === 'addCarForm') {
        event.preventDefault();

        const carName = document.getElementById('carName');
        const carDescription = document.getElementById('carDescription');
        const carImageURL = document.getElementById('carImageURL');
        const carYear = document.getElementById('carYear');
        const carHorsepower = document.getElementById('carHorsepower');
        const carAcceleration = document.getElementById('carAcceleration');
        const carWeight = document.getElementById('carWeight');

        // Validate that all fields are filled (Does nothing if not filled in correctly)
        if (!carName.value || !carDescription.value || !carYear.value || !carHorsepower.value || !carAcceleration.value || !carWeight.value) {
            showToast('Please fill in all form details', 'danger')
            return;
        }

        const data = {
            name: carName.value,
            description: carDescription.value,
            image: carImageURL.value,
            year: carYear.value,
            horsepower: carHorsepower.value,
            acceleration: carAcceleration.value,
            weight: carWeight.value
        }

        try {
            const response = await fetch('/cars/add', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const responseData = await response.json();

            if (responseData.success) { 
                // Clear the form if the data submitted correctly 
                carName.value = '';
                carDescription.value = '';
                carImageURL.value = '';
                carYear.value = '';
                carHorsepower.value = '';
                carAcceleration.value = '';
                carWeight.value = '';

                showToast('Thank you for adding a car', 'warning')

                // Reload all dynamic data on site as new car was added
                await loadCarData(); 
                await loadCarDescriptions();
                await loadVoteOptions();
            }

        } catch (error) {
            console.error('Error adding car:', error);
            showToast('Failed to add car. Please try again.', 'danger');
        }
    }
});

async function loadCarData() { // Updates the table with the data from the cars
    try {
        const response = await fetch('/cars/data');
        const carData = await response.json();
        
        const tbody = document.querySelector('table tbody');
        tbody.innerHTML = '';
        
        for (const [carId, car] of Object.entries(carData)) {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${car.carName}</td>
                <td>${car.year}</td>
                <td>${car.horsepower}</td>
                <td>${car.acceleration}</td>
                <td>${car.weight}</td>
            `;
            tbody.appendChild(row);
        }
    } catch (error) {
        console.error('Error loading car data:', error);
        showToast('Unable to load car data.', 'danger');
    }
}

async function loadCarDescriptions() { // Updates the car descriptions section
    try {
        const response = await fetch('/cars/data');
        const cars = await response.json();
        
        const carsList = document.getElementById('carsList');
        carsList.innerHTML = '';
        
        for (const [id, car] of Object.entries(cars)) {
            if (car.description) {
                const carDiv = document.createElement('div');
                carDiv.className = 'mb-5';
                
                carDiv.innerHTML = `
                    <h2 class="mt-4 mb-4">${car.carName}</h2>
                    <div class="text-center mt-4" style="max-width: 600px; margin: 0 auto;">
                        ${car.image ? `<img src="${car.image}" alt="${car.carName}" class="image-style mb-3">` : ''}
                        <p class="mb-3" style="line-height: 1.6;">${car.description}</p>
                    </div>
                `;
                
                carsList.appendChild(carDiv);
            }
        }
    } catch (error) {
        console.error('Error loading car descriptions:', error);
        showToast('Unable to load car descriptions.', 'warning');
    }
}

//
// VOTING SYSTEM
// 

async function loadVotes() { // Loads the votes from votes.json file
    try {
        const response = await fetch('/votes');
        const voteData = await response.json();
    } catch (error) {
        console.error('Error loading votes:', error);
        showToast('Unable to load current votes.', 'danger');
    }
}

async function loadVoteResults() { // Loads vote results into the VoteResults section
    try {
        const response = await fetch('/votes');
        const popular = await fetch('/votes/popular');
        const votes = await response.json();
        const popularData = await popular.json();
        
        const votesList = document.getElementById('votesList');
        votesList.innerHTML = '';
        
        for (const [carId, voteData] of Object.entries(votes)) {
            const voteItem = document.createElement('p');
            voteItem.textContent = `${voteData.name}: ${voteData.votes} votes`;
            votesList.appendChild(voteItem);
        }

        // Display the most popular car
        const popularItem = document.createElement('p');
        popularItem.style.fontWeight = 'bold';
        popularItem.style.marginTop = '1rem';
        popularItem.style.paddingTop = '1rem';
        popularItem.style.borderTop = '1px solid #ddd';
        popularItem.textContent = `Most Popular: ${popularData.carName} with ${popularData.votes} votes`;
        votesList.appendChild(popularItem);
    } catch (error) {
        console.error('Error loading vote results:', error);
        showToast('Unable to load vote results.', 'danger');
    }
}

async function loadVoteOptions() { // Updates the options for which cars you can vote for after adding a new car
    try {
        const response = await fetch('/cars/data');
        const cars = await response.json();
        
        const selectElement = document.getElementById('CarVote');
        
        // Clear existing options except the first one (reloading all the names of the cars from cars.json)
        while (selectElement.options.length > 1) {
            selectElement.remove(1);
        }
        
        // ReAdding option for each car
        for (const [id, car] of Object.entries(cars)) {
            const option = document.createElement('option');
            option.value = id;
            option.textContent = car.carName;
            selectElement.appendChild(option);
        }
    } catch (error) {
        console.error('Error loading vote options:', error);
        showToast('Unable to load car options for voting.', 'danger');
    }
}

//
// UTILITY FUNCTIONS
// 


function scrollToSection(sectionId) { // Enables the Navbar to scroll smoothly to each section
    const element = document.getElementById(sectionId);
    if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
    }
}

// Reusable Bootstrap toast helper (supports optional id and persistent toasts)
// Claude Haiku 4.5. - Prompt 'Create a Toast Function which handles server health status and shows error codes with a 3 second time limit on them'
function showToast(message, variant = 'danger', timeout = 3000, id = null) {
    const container = document.getElementById('ToastArea');
    if (!container) return;

    // If an id is provided and a toast exists, update and re-show it
    if (id) {
        const existing = document.getElementById(id);
        if (existing) {
            existing.querySelector('.toast-body').textContent = message;
            existing.className = `toast align-items-center text-bg-${variant} border-0`;
            const existingToast = bootstrap.Toast.getOrCreateInstance(existing, {
                autohide: timeout > 0,
                delay: timeout
            });
            existingToast.show();
            return;
        }
    }

    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
        <div class="toast align-items-center text-bg-${variant} border-0" role="alert" aria-live="assertive" aria-atomic="true">
            <div class="d-flex">
                <div class="toast-body">${message}</div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
            </div>
        </div>
    `;

    const toastEl = wrapper.firstElementChild;
    if (id) toastEl.id = id;
    container.appendChild(toastEl);

    const toast = new bootstrap.Toast(toastEl, {
        autohide: timeout > 0,
        delay: timeout
    });

    toastEl.addEventListener('hidden.bs.toast', () => {
        toastEl.remove();
    }, { once: true });

    toast.show();
}

function dismissToast(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const toast = bootstrap.Toast.getOrCreateInstance(el);
    toast.hide();
}

// Server status monitor using toasts
let serverDown = false;
async function checkServerStatus() {
    try {
        const resp = await fetch('/health', { cache: 'no-store' });
        if (resp.ok) {
            if (serverDown) {
                serverDown = false;
                dismissToast('ServerDownToast');
                showToast('Server connection restored.', 'success', 3000);
            }
        } else {
            if (!serverDown) {
                serverDown = true;
                showToast('Server unavailable. Please try again later.', 'danger', 0, 'ServerDownToast');
            }
        }
    } catch (err) {
        if (!serverDown) {
            serverDown = true;
            showToast('Server unavailable. Please try again later.', 'danger', 0, 'ServerDownToast');
        }
    }
}

window.addEventListener('online', checkServerStatus);
window.addEventListener('offline', () => {
    showToast('You are offline. Some features may not work.', 'warning', 0, 'OfflineToast');
});

// Start periodic checks (run immediately, then every 5s) 
// Claude Haiku 4.5. Prompt 'Can you increase the frequency of my health checks of server'
const HEALTH_CHECK_INTERVAL_MS = 5000;
checkServerStatus();
setInterval(checkServerStatus, HEALTH_CHECK_INTERVAL_MS);
