// Use window.onload to ensure all libraries (Leaflet) are loaded
window.onload = () => {
    
    // --- Element References ---
    const searchInput = document.getElementById("search-input");
    const searchBtn = document.getElementById("search-btn");
    const searchLoading = document.getElementById("search-loading");
    const searchError = document.getElementById("search-error");
    const dashboardContent = document.getElementById("dashboard-content");
    const locationNameEl = document.getElementById("location-name");
    const mainTempEl = document.getElementById("main-temp");
    const windValueEl = document.getElementById("wind-value");
    // const humidityValueEl = document.getElementById("humidity-value"); // REMOVED
    const aqiValueEl = document.getElementById("aqi-value");
    
    const chatFab = document.getElementById("chat-fab");
    const chatContainer = document.getElementById("chat-container");
    const closeChatBtn = document.getElementById("close-chat-btn");
    const chatBox = document.getElementById("chat-box");
    const chatInput = document.getElementById("chat-input");
    const chatSendBtn = document.getElementById("chat-send-btn");
    
    // --- Global Variables ---
    let map;
    let searchedMarker;
    let clickPopup;
    
    // --- 1. Initialize Leaflet Map ---
    function initMap() {
        try {
            map = L.map('map').setView([20, 15], 2); // Global view
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            }).addTo(map);
            
            fetchCapitalsData();
            map.on('click', onMapClick);
        } catch (e) {
            console.error("Map initialization failed:", e);
            document.getElementById('map').innerHTML = '<p class="text-red-500 text-center">Error loading map. Please refresh.</p>';
        }
    }

    // --- 2. Fetch and Display Capitals on Map ---
    async function fetchCapitalsData() {
        try {
            const response = await fetch('/capitals-weather');
            if (!response.ok) throw new Error("Failed to fetch capitals");
            const capitals = await response.json();
            
            capitals.forEach(capital => {
                const popupContent = `
                    <div class="capital-popup">
                        <strong>${capital.name}</strong><br>
                        ${capital.temp}°C
                    </div>`;
                
                L.marker([capital.lat, capital.lon])
                    .bindPopup(popupContent)
                    .addTo(map);
            });
        } catch (error) {
            console.error("Error fetching capitals:", error);
        }
    }

    // --- 3. Handle Map Click Event ---
    async function onMapClick(e) {
        const { lat, lng } = e.latlng;
        
        if (clickPopup) {
            map.removeLayer(clickPopup);
        }

        clickPopup = L.popup()
            .setLatLng(e.latlng)
            .setContent("Fetching weather...")
            .openOn(map);

        try {
            const response = await fetch(`/weather?lat=${lat}&lon=${lng}`);
            if (!response.ok) throw new Error("No weather data found.");
            
            const data = await response.json();
            
            // Pass to updated formatter
            const popupContent = formatWeatherPopup(data);
            clickPopup.setContent(popupContent);

        } catch (error) {
            console.error("Map click error:", error);
            clickPopup.setContent(`Error: ${error.message}`);
        }
    }

    // --- 4. Format Map Click Popup HTML (Updated) ---
    function formatWeatherPopup(data) {
        const temp = data.temperature !== null ? `${data.temperature.toFixed(1)}°C` : 'N/A';
        const wind = data.windspeed !== null ? `${data.windspeed.toFixed(1)} km/h` : 'N/A';
        // const humidity = data.humidity !== null ? `${data.humidity.toFixed(0)}%` : 'N/A'; // REMOVED
        const aqi = data.aqi !== null ? `${data.aqi.toFixed(0)}` : 'N/A';

        // Humidity line removed from HTML
        return `
            <div class="map-click-popup">
                <strong>Current Weather</strong>
                <p><strong>Temp:</strong> ${temp}</p>
                <p><strong>Wind:</strong> ${wind}</p>
                <p><strong>AQI:</strong> ${aqi}</p>
            </div>
        `;
    }

    // --- 5. Dashboard Search Logic ---
    async function handleSearch() {
        const city = searchInput.value.trim();
        if (!city) return;

        searchLoading.classList.remove("hidden");
        searchError.classList.add("hidden");
        dashboardContent.classList.add("hidden");

        try {
            // Step 1: Geocode city
            const searchResponse = await fetch(`/search?city=${encodeURIComponent(city)}`);
            if (!searchResponse.ok) {
                const errData = await searchResponse.json();
                throw new Error(errData.error || `City not found: ${city}`);
            }
            const location = await searchResponse.json();

            // Step 2: Fetch weather for this location
            const weatherResponse = await fetch(`/weather?lat=${location.lat}&lon=${location.lon}`);
            if (!weatherResponse.ok) throw new Error("Failed to fetch weather");
            const weatherData = await weatherResponse.json();

            // Step 3: Update UI
            updateDashboardUI(weatherData, location.name);
            
            // Step 4: Update Map
            map.setView([location.lat, location.lon], 10);
            
            if (searchedMarker) map.removeLayer(searchedMarker);
            if (clickPopup) map.removeLayer(clickPopup);
            
            const searchedIcon = L.divIcon({
                className: 'searched-location-icon',
                iconSize: [16, 16]
            });
            
            searchedMarker = L.marker([location.lat, location.lon], { icon: searchedIcon })
                .addTo(map)
                .bindPopup(`<strong>${location.name}</strong>`)
                .openPopup();
            
        } catch (error) {
            console.error("Search error:", error);
            searchError.textContent = error.message;
            searchError.classList.remove("hidden");
        } finally {
            searchLoading.classList.add("hidden");
        }
    }
    
    // --- 6. Update Dashboard UI Helper (Updated) ---
    function updateDashboardUI(data, locationName) {
        locationNameEl.textContent = locationName.split(',')[0];
        
        mainTempEl.textContent = data.temperature !== null ? data.temperature.toFixed(0) : '--';
        windValueEl.textContent = data.windspeed !== null ? `${data.windspeed.toFixed(0)} km/h` : '--';
        // humidityValueEl.textContent = data.humidity !== null ? `${data.humidity.toFixed(0)} %` : '--'; // REMOVED
        aqiValueEl.textContent = data.aqi !== null ? data.aqi.toFixed(0) : '--';
        
        dashboardContent.classList.remove("hidden");
    }

    // --- 7. Chatbot UI Logic ---
    function toggleChat() {
        chatContainer.classList.toggle("hidden");
        
        if (!chatContainer.classList.contains("hidden")) {
            chatContainer.classList.add("open");
        } else {
            chatContainer.classList.remove("open");
        }
    }

    function addChatMessage(message, sender, html = false) {
        const messageDiv = document.createElement("div");
        messageDiv.className = `message ${sender}-message max-w-xs p-3 rounded-lg`;
        
        if (sender === 'bot') {
            messageDiv.classList.add("bg-gray-200", "rounded-bl-none");
        } else {
            messageDiv.classList.add("bg-blue-600", "text-white", "ml-auto", "rounded-br-none");
        }
        
        if (html) {
            messageDiv.innerHTML = message;
        } else {
            messageDiv.textContent = message;
        }
        
        chatBox.appendChild(messageDiv);
        chatBox.scrollTop = chatBox.scrollHeight;
    }

    // --- 8. Chatbot Send Logic ---
    async function handleChatSend() {
        const message = chatInput.value.trim();
        if (!message) return;
        
        addChatMessage(message, "user");
        chatInput.value = "";
        
        try {
            const response = await fetch('/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: message })
            });
            if (!response.ok) throw new Error("Chat server error");
            const data = await response.json();

            if (data.response_type === 'text') {
                addChatMessage(data.data, "bot");
            } else if (data.response_type === 'forecast') {
                const forecastHtml = formatForecast(data.data, data.location);
                addChatMessage(forecastHtml, "bot", true);
            }
            
        } catch (error) {
            console.error("Chat error:", error);
            addChatMessage("Sorry, I'm having trouble connecting.", "bot");
        }
    }

    // --- 9. Chatbot Forecast Formatter ---
    function formatForecast(forecastData, location) {
        let html = `<strong class="block mb-2">7-Day Forecast for ${location.split(',')[0]}:</strong>`;
        html += '<div class="space-y-2">';
        
        forecastData.forEach(day => {
            html += `
                <div class="flex justify-between items-center text-sm p-2 bg-white rounded shadow-sm">
                    <span class="font-medium text-gray-700">${day.time}</span>
                    <span class="text-gray-500">${weathercodeToIcon(day.weathercode)}</span>
                    <span class="font-semibold text-gray-900">${day.temperature_2m_max}° / ${day.temperature_2m_min}°</span>
                </div>
            `;
        });
        
        html += '</div>';
        return html;
    }

    function weathercodeToIcon(code) {
        if ([0, 1].includes(code)) return '☀️';
        if ([2].includes(code)) return '⛅️';
        if ([3].includes(code)) return '☁️';
        if ([45, 48].includes(code)) return '🌫️';
        if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return '🌧️';
        if ([71, 73, 75, 77, 85, 86].includes(code)) return '❄️';
        if ([95, 96, 99].includes(code)) return '⛈️';
        return '🌡️';
    }

    // --- 10. Event Listeners ---
    if (searchBtn && searchInput) {
        searchBtn.addEventListener("click", handleSearch);
        searchInput.addEventListener("keypress", (e) => {
            if (e.key === "Enter") handleSearch();
        });
    }
    
    if (chatFab && closeChatBtn && chatContainer) {
        chatFab.addEventListener("click", toggleChat);
        closeChatBtn.addEventListener("click", toggleChat);
    }
    
    if (chatSendBtn && chatInput) {
        chatSendBtn.addEventListener("click", handleChatSend);
        chatInput.addEventListener("keypress", (e) => {
            if (e.key === "Enter") handleChatSend();
        });
    }

    // --- Initial Load ---
    initMap();
};