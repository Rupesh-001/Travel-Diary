// Page Navigation
function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(pageId).classList.add('active');
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  event.target.classList.add('active');

  // If navigating to Add Entry, initialize map
  if (pageId === 'add-entry') {
    setTimeout(() => {
      initMap(); // Make sure the map is visible before initializing
    }, 200);
  }
}

// Data
let trips = JSON.parse(localStorage.getItem('travelDiary')) || [];
let photoData = [];
let selectedLatLng = null;

// Update Stats
function updateStats() {
  document.getElementById('total-trips').textContent = trips.length;
  let photosCount = trips.reduce((a, t) => a + (t.photos ? t.photos.length : 0), 0);
  document.getElementById('total-photos').textContent = photosCount;
}

// Add Entry
document.getElementById('entry-form')?.addEventListener('submit', function (e) {
  e.preventDefault();
  let title = document.getElementById('trip-title').value;
  let date = document.getElementById('trip-date').value;
  let location = document.getElementById('trip-location').value;
  let desc = document.getElementById('trip-description').value;

  trips.push({
    id: Date.now(),
    title,
    date,
    location,
    coords: selectedLatLng,
    description: desc,
    photos: [...photoData]
  });

  localStorage.setItem('travelDiary', JSON.stringify(trips));
  alert('Trip Saved!');
  photoData = [];
  selectedLatLng = null;
  document.getElementById('entry-form').reset();
  document.getElementById('photo-preview').innerHTML = '';
  showPage('diary');
  loadDiary();
  loadGallery();
  updateStats();
});

// Photo Preview
document.getElementById('trip-photos')?.addEventListener('change', function (e) {
  let files = Array.from(e.target.files);
  let preview = document.getElementById('photo-preview');
  preview.innerHTML = '';
  photoData = [];
  files.forEach(f => {
    let reader = new FileReader();
    reader.onload = function (ev) {
      photoData.push(ev.target.result);
      let img = document.createElement('img');
      img.src = ev.target.result;
      preview.appendChild(img);
    };
    reader.readAsDataURL(f);
  });
});

// Load Diary
function loadDiary() {
  let container = document.getElementById('trips-container');
  container.innerHTML = '';
  trips.forEach(t => {
    let div = document.createElement('div');
    div.className = 'trip-card';
    div.innerHTML = `<h3>${t.title}</h3>
                     <p><strong>${t.date}</strong> | ${t.location}</p>
                     <p>${t.description}</p>`;
    container.appendChild(div);
  });
}

// Load Gallery
function loadGallery() {
  let gallery = document.getElementById('gallery-container');
  gallery.innerHTML = '';
  trips.forEach(t => {
    if (t.photos) {
      t.photos.forEach(photo => {
        let img = document.createElement('img');
        img.src = photo;
        gallery.appendChild(img);
      });
    }
  });
}

// Map Initialization
let mapInitialized = false;
let marker;
let map;

function initMap() {
  if (mapInitialized) {
    map.invalidateSize(); // Refresh map if already initialized
    return;
  }

  map = L.map("map").setView([20.5937, 78.9629], 5); // Centered on India

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "© OpenStreetMap contributors"
  }).addTo(map);

  // Geocoder
  L.Control.geocoder({
    defaultMarkGeocode: false
  })
    .on("markgeocode", function (e) {
      const latlng = e.geocode.center;
      if (marker) map.removeLayer(marker);
      marker = L.marker(latlng).addTo(map);
      map.setView(latlng, 10);
      selectedLatLng = latlng;
      document.getElementById("trip-location").value = e.geocode.name;
    })
    .addTo(map);

  // Auto-locate user
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition((pos) => {
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      map.setView([lat, lng], 10);
      selectedLatLng = { lat, lng };
      if (marker) map.removeLayer(marker);
      marker = L.marker([lat, lng]).addTo(map).bindPopup("You are here").openPopup();

      // Reverse geocode to fill location field
      fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`)
        .then(res => res.json())
        .then(data => {
          if (data.display_name) {
            document.getElementById("trip-location").value = data.display_name;
          }
        });
    });
  }

  mapInitialized = true;
}

// Initialize App
updateStats();
loadDiary();
loadGallery();
