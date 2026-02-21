from flask import Flask, render_template, request, jsonify
import requests
import pandas as pd
from geopy.geocoders import Nominatim
from datetime import datetime
import re
import json

# --- Initialize App and Geopy ---
app = Flask(__name__)
geolocator = Nominatim(user_agent="weather-dashboard-app")

# --- API Base URLs ---
METEO_API_URL = "https://api.open-meteo.com/v1/forecast"
AIR_QUALITY_API_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"

# --- Helper: Geocoding ---
def get_lat_lon(city_name):
    """Converts a city name to latitude, longitude, and full name."""
    try:
        location = geolocator.geocode(city_name)
        if location:
            return location.latitude, location.longitude, location.address
    except Exception as e:
        print(f"Error geocoding {city_name}: {e}")
    return None, None, None

# --- NEW Helper: Chatbot Intent Parser ---
def parse_intent(message):
    """Smarter intent and entity parser."""
    message_lower = message.lower().strip()
    
    # Intent keywords
    greet_words = ['hello', 'hi', 'hey']
    current_words = ['current', 'now', 'right now']
    forecast_words = ['forecast', 'tomorrow', 'next few days', 'later']
    
    # Find intent
    intent = 'unknown'
    if any(word in message_lower for word in greet_words):
        intent = 'greet'
    elif any(word in message_lower for word in current_words):
        intent = 'current_weather'
    elif any(word in message_lower for word in forecast_words):
        intent = 'forecast'
    
    # If intent is greet, no location
    if intent == 'greet':
        return intent, None

    # Location extraction: remove keywords and prepositions
    stop_words = [
        'what', 'is', 'the', 'weather', 'forecast', 'current', 'right', 'now',
        'for', 'in', 'of', 'at', 'tomorrow', 'average', 'historical', 'analysis',
        'give', 'me', 'tell', 'me', 'about', 'later'
    ] + greet_words + current_words + forecast_words
    
    # Split message into words
    words = message_lower.split()
    
    # Filter out stop words
    location_words = [word for word in words if word not in stop_words]
    
    # The remaining words are the location
    location_name = " ".join(location_words).strip()
    
    if not location_name:
        return intent, None # No location found
    
    return intent, location_name

# --- Main App Route ---
@app.route('/')
def index():
    """Serves the main HTML page."""
    return render_template('index.html')

# --- API Endpoint: Dashboard/Map Weather ---
@app.route('/weather')
def get_weather():
    """Fetches all dashboard data for a specific lat/lon."""
    try:
        lat = request.args.get('lat')
        lon = request.args.get('lon')

        if not lat or not lon:
            return jsonify({"error": "Missing lat/lon parameters"}), 400

        # 1. Fetch Current Weather (Temp, Wind) - Humidity removed
        meteo_params = {
            'latitude': lat,
            'longitude': lon,
            'current_weather': 'true',
        }
        response_meteo = requests.get(METEO_API_URL, params=meteo_params, timeout=10)
        response_meteo.raise_for_status()
        meteo_data = response_meteo.json()

        # 2. Fetch Air Quality
        aqi_params = {
            'latitude': lat,
            'longitude': lon,
            'hourly': 'european_aqi'
        }
        response_aqi = requests.get(AIR_QUALITY_API_URL, params=aqi_params, timeout=10)
        response_aqi.raise_for_status()
        aqi_data = response_aqi.json()

        current_aqi = None
        if 'hourly' in aqi_data and 'european_aqi' in aqi_data['hourly']:
            for aqi in aqi_data['hourly']['european_aqi']:
                if aqi is not None:
                    current_aqi = aqi
                    break

        # 3. Combine Data - Humidity removed
        dashboard_data = {
            "temperature": meteo_data.get('current_weather', {}).get('temperature'),
            "windspeed": meteo_data.get('current_weather', {}).get('windspeed'),
            "aqi": current_aqi
        }
        
        return jsonify(dashboard_data)

    except requests.exceptions.Timeout:
        print("Request timeout in /weather")
        return jsonify({"error": "Request timeout"}), 504
    except Exception as e:
        print(f"Error in /weather: {e}")
        return jsonify({"error": "Failed to fetch weather data"}), 500

# --- API Endpoint: Map Search ---
@app.route('/search')
def search_city():
    """Geocodes a city name to lat/lon."""
    city = request.args.get('city')
    if not city:
        return jsonify({"error": "Missing city parameter"}), 400
    
    lat, lon, name = get_lat_lon(city)
    if lat and lon:
        return jsonify({"lat": lat, "lon": lon, "name": name})
    else:
        return jsonify({"error": f"Could not find location: {city}"}), 404

# --- API Endpoint: World Capitals Temperatures ---
@app.route('/capitals-weather')
def get_capitals_weather():
    """Fetches current temperature for all capitals in capitals.json."""
    try:
        with open('capitals.json', 'r') as f:
            capitals = json.load(f)

        lats = [c['lat'] for c in capitals]
        lons = [c['lon'] for c in capitals]

        params = {
            'latitude': ",".join(map(str, lats)),
            'longitude': ",".join(map(str, lons)),
            'current_weather': 'true'
        }
        
        response = requests.get(METEO_API_URL, params=params, timeout=10)
        response.raise_for_status()
        data = response.json()
        
        weather_data = data.get('current_weather', {})
        temps = weather_data.get('temperature', [])
        
        results = []
        for i, capital in enumerate(capitals):
            results.append({
                "name": capital['name'],
                "lat": capital['lat'],
                "lon": capital['lon'],
                "temp": temps[i] if i < len(temps) else 'N/A'
            })
            
        return jsonify(results)
    
    except FileNotFoundError:
        print("capitals.json file not found")
        return jsonify({"error": "Capitals data file not found"}), 500
    except requests.exceptions.Timeout:
        print("Request timeout in /capitals-weather")
        return jsonify({"error": "Request timeout"}), 504
    except Exception as e:
        print(f"Error in /capitals-weather: {e}")
        return jsonify({"error": "Failed to fetch capitals data"}), 500

# --- API Endpoint: Chatbot ---
@app.route('/chat', methods=['POST'])
def chat():
    """Handles chatbot messages."""
    try:
        user_message = request.json.get('message')
        if not user_message:
            return jsonify({'response_type': 'text', 'data': 'Please send a message.'}), 400
        
        # Uses the NEW parser
        intent, location_name = parse_intent(user_message)

        if intent == 'greet':
            response_data = "Hello! Ask me for the 'current weather' or 'forecast' for any city."
            return jsonify({'response_type': 'text', 'data': response_data})

        # This check is now more effective
        if not location_name:
            if intent == 'unknown':
                return jsonify({'response_type': 'text', 'data': "Sorry, I don't understand. You can ask me about 'current weather' or 'forecast'."})
            else:
                return jsonify({'response_type': 'text', 'data': f"I can get the {intent.replace('_', ' ')} for you, but for which location?"})
        
        lat, lon, name = get_lat_lon(location_name)
        if not lat:
            response_data = f"Sorry, I couldn't find '{location_name}'."
            return jsonify({'response_type': 'text', 'data': response_data})

        if intent == 'current_weather':
            meteo_params = {'latitude': lat, 'longitude': lon, 'current_weather': 'true'}
            response = requests.get(METEO_API_URL, params=meteo_params, timeout=10).json()
            temp = response.get('current_weather', {}).get('temperature')
            wind = response.get('current_weather', {}).get('windspeed')
            response_data = f"The current weather in {name} is {temp}°C with winds of {wind} km/h."
            return jsonify({'response_type': 'text', 'data': response_data})
        
        if intent == 'forecast':
            forecast_params = {
                'latitude': lat, 'longitude': lon,
                'daily': ['temperature_2m_max', 'temperature_2m_min', 'weathercode'],
                'forecast_days': 7
            }
            response = requests.get(METEO_API_URL, params=forecast_params, timeout=10).json()
            df = pd.DataFrame(response.get('daily', {}))
            df['time'] = pd.to_datetime(df['time']).dt.strftime('%a, %b %d')
            response_data = df.to_dict('records')
            return jsonify({'response_type': 'forecast', 'data': response_data, 'location': name})

        response_data = "Sorry, I'm not sure how to help. Try 'forecast for London'."
        return jsonify({'response_type': 'text', 'data': response_data})
        
    except requests.exceptions.Timeout:
        return jsonify({'response_type': 'text', 'data': 'Request timeout. Please try again.'}), 504
    except Exception as e:
        print(f"Error in /chat: {e}")
        return jsonify({'response_type': 'text', 'data': 'Sorry, something went wrong.'}), 500

# --- Run the App ---
if __name__ == '__main__':
    app.run(debug=True)