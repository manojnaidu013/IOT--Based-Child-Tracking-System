// IMPORTANT: PASTE YOUR FIREBASE CONFIGURATION OBJECT HERE
const firebaseConfig = {
  apiKey: "AIzaSyBRYyTo3lmb9LVjHkgaIDBThUYVxQi5s_4",
  authDomain: "child-tracker-68920.firebaseapp.com",
  databaseURL: "https://child-tracker-68920-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "child-tracker-68920",
  storageBucket: "child-tracker-68920.firebasestorage.app",
  messagingSenderId: "674041521751",
  appId: "1:674041521751:web:e013eca5eefd84f6cfe512",
  measurementId: "G-23EBBGXRHC"
};


// --- Initialize Firebase ---
firebase.initializeApp(firebaseConfig);
const database = firebase.database();

// --- DOM Elements ---
const setupModal = document.getElementById('setup-modal');
const mainContent = document.getElementById('main-content');
const nameInput = document.getElementById('childNameInput');
const startBtn = document.getElementById('start-tracking-btn');
const displayName = document.getElementById('displayName');
const displayLat = document.getElementById('displayLat');
const displayLng = document.getElementById('displayLng');
const lastUpdateEl = document.getElementById('lastUpdate');

// --- Map Initialization ---
const map = L.map('map').setView([0, 0], 2);
let childMarker = null;

// Add a dark tile layer for our space theme
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19
}).addTo(map);



const rocketIcon = L.icon({
  iconUrl: 'pointer_icon.png',
  iconSize: [40, 60],   // marker size
  iconAnchor: [20, 40], // bottom-center of pointer on the location
  popupAnchor: [0, -40] // popup above the pointer
});




// --- Firebase Logic ---
const childRef = database.ref('child_1');

// --- Event Listeners ---
startBtn.addEventListener('click', () => {
    const newName = nameInput.value.trim();
    if (newName) {
        // Update the 'name' field in Firebase
        childRef.update({ name: newName })
            .then(() => {
                // Hide the setup modal and show the main dashboard
                setupModal.classList.add('hidden');
                mainContent.classList.add('visible');
                nameInput.value = ''; // Clear input
                setTimeout(() => {
                    map.invalidateSize();
                }, 500);
            })
            .catch((error) => {
                console.error("Error updating name: ", error);
                alert('Failed to start mission. Check console for errors.');
            });
    } else {
        alert('Please enter your little explorer\'s name.');
    }
});

// Listen for real-time data changes
childRef.on('value', (snapshot) => {
    const data = snapshot.val();
    
    if (data) {
        // Update the display text on the website
        displayName.textContent = data.name || 'N/A';
        displayLat.textContent = data.latitude ? parseFloat(data.latitude).toFixed(5) : '...';
        displayLng.textContent = data.longitude ? parseFloat(data.longitude).toFixed(5) : '...';
        lastUpdateEl.textContent = new Date().toLocaleTimeString();

        // Update the map marker
        const lat = parseFloat(data.latitude);
        const lng = parseFloat(data.longitude);

        if (!isNaN(lat) && !isNaN(lng)) {
            const position = [lat, lng];
            
            if (childMarker) {
                childMarker.setLatLng(position);
            } else {
                // Create a new marker with our custom rocket icon
                childMarker = L.marker(position, { icon: rocketIcon }).addTo(map);
            }
            
            childMarker.bindPopup(`<b>🚀 ${data.name || 'Explorer'}</b><br>On an adventure!`);
            
            // Smoothly pan the map to the new location
            map.flyTo(position, 16); // Zoom level 16 is good for streets
            fetchLocationName(lat, lng);
        }
    } else {
        console.log("Awaiting signal from explorer...");
    }
});

const displayLocation = document.getElementById('displayLocation');

// --- Geoapify Reverse Geocoding Function ---
function fetchLocationName(lat, lng) {
    const apiKey = "26dbb5e7816045f89d5b7c170f503454"; // Your Geoapify key
    const url = `https://api.geoapify.com/v1/geocode/reverse?lat=${lat}&lon=${lng}&apiKey=${apiKey}`;

    fetch(url)
        .then(response => response.json())
        .then(result => {
            if (result && result.features && result.features.length > 0) {
                const props = result.features[0].properties;
                // Construct a clean location string
                const locationName = `${props.city || props.town || props.village || ''} ${props.state || ''}, ${props.country || ''}`;
                displayLocation.textContent = locationName.trim() || "Unknown location";
            } else {
                displayLocation.textContent = "Unknown location";
            }
        })
        .catch(error => {
            console.error('Geoapify error:', error);
            displayLocation.textContent = "Location unavailable";
        });
}
