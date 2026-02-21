# 🌦️ World Weather Dashboard Project Documentation

This project is an automated, interactive weather dashboard. It provides a comprehensive, all-in-one interface for users to get global and local weather information quickly and efficiently. It combines an interactive map, a search-driven dashboard, and a conversational chatbot into a single web application.

## ❖ Problem Statement

Getting a complete weather overview is often fragmented. Users frequently have to check different websites or apps for a map, separate sites for current statistics (like AQI or wind), and another for a multi-day forecast. This project solves that problem by providing a single, fast, and free solution that unifies all these features with an interactive and user-friendly interface.

## ❖ Key Features

Interactive World Map: A fast, full-page map (via Leaflet.js) pre-populated with temperature markers for ~50 major world capitals.

Click-to-Query: Click anywhere on the map to get an instant pop-up with the local Temperature, Wind Speed, and AQI for that exact latitude/longitude.

Search-driven Dashboard: Search for any city in the world. The map will instantly zoom to that location, and the dashboard will update with the city's current weather.

Pop-up AI Chatbot: A floating chat icon opens a conversational chatbot that understands natural language requests (e.g., "forecast for london" or "current weather in new york").

Clean, Responsive UI: Built with Tailwind CSS for a modern, responsive-first design that looks great on all devices.

Zero API Keys: Uses the Open-Meteo API, which requires no API keys, making setup and deployment simple.

## ❖ Technology Stack

| Category | Technology | Purpose |
| :--- | :--- | :--- |
| **Backend** | Python, Flask | Core application logic and API endpoints. |
| **Prod Server** | Gunicorn | Production-ready web server for deployment. |
| **Geocoding** | geopy | Converts city names into latitude and longitude. |
| **Data Handling** | pandas | Used in chatbot for data parsing and analysis. |
| **Frontend** | HTML, Tailwind CSS, JavaScript | User interface and interactivity. |
| **Mapping** | Leaflet.js | Interactive map client for weather visualization. |
| **Data Source** | Open-Meteo API | Provides weather, forecast, and AQI data. |
| **Data Store** | capitals.json | Stores initial data for map markers. |

## ❖ Project Structure

Weather_Forecast/
│
├── venv/                 # Python virtual environment
├── static/               # Static files
│   ├── script.js         # Frontend JavaScript
│   └── style.css         # Custom CSS
├── templates/            # HTML templates
│   └── index.html        # Main (and only) HTML page
│
├── app.py                # Main Flask application
├── requirements.txt      # Python dependencies
├── capitals.json         # Data for map markers
├── .gitignore            # Files for Git to ignore
└── README.md             # This file


## ❖ Setup and Installation

Follow these steps to set up and run the project locally.

### 1. Prerequisites

Python (3.7+): Ensure Python is installed.

Git: For cloning the repository.

### 2. Clone the Repository

git clone [https://github.com/Dev-Ansh15/Weather_Forecast.git](https://github.com/Dev-Ansh15/Weather_Forecast.git)
cd Weather_Forecast


### 3. Set Up Python Environment

Create, activate, and install dependencies into a virtual environment.

# Create a virtual environment
python -m venv venv

# Activate it (Choose one based on your OS)
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install all required packages from the requirements.txt file
pip install -r requirements.txt


### 4. Data File

The capitals.json file is included in the repository. No further data setup is required.

### 5. Application Configuration

No API keys or configuration files are needed! The application is ready to run.

## ❖ How to Run

Ensure you have activated your Python virtual environment.

From the project's root directory (Weather_Forecast/), start the Flask server:

python app.py


Then open your browser and navigate to:

👉 http://127.0.0.1:5000

You can now interact with the dashboard!

## ❖ How to Deploy (Online)

Follow these steps to deploy your project on Render.com for free.

### 1. Push Your Code to GitHub

Make sure your latest code, especially the updated requirements.txt file (which includes gunicorn), is pushed to your GitHub repository.

### 2. Deploy on Render

Create an Account: Go to Render.com and sign up for a free account. Connect your GitHub account.

Create a New "Web Service":

On the Render Dashboard, click "New +" and select "Web Service".

Select your GitHub repository (Weather_Forecast).

Configure the Service:

Name: Give your project a unique name (e.g., my-weather-dashboard). This will be part of your URL.

Root Directory: Leave this blank.

Environment: Select "Python 3".

Region: Choose a region closest to you.

Branch: Select main.

Build Command: pip install -r requirements.txt

Start Command: gunicorn app:app
(This tells Render to run the app object from your app.py file using gunicorn).

Instance Type: Select the "Free" plan.

## Deploy:

Click the "Create Web Service" button.

Render will pull your code, install the dependencies, and start the gunicorn server. The first deploy may take a few minutes.

Once it's live, you'll see a "Published" status and your project's new public URL (e.g., https://my-weather-dashboard.onrender.com)
