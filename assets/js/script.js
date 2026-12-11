
const $ = (id) => document.getElementById(id);

// HTML Elements
const search = $("search");
const searchBtn = $("search-btn");
const weather_img = $("weatherImg");
const currentDate = $("current-date");
const temperature = $("temperature");
const weatherCondition = $("weather-condition");
const city = $("current-city");
const feel_like = $("feels-like");
const windSpeed = $("wind-speed");
const rainAmount = $("rain-amount");
const humidity = $("humidity");
const cloudCover = $("cloud-cover");
const air_quality = $("air-quality");

// Cache Settings
const CACHE_TIME = 30 * 60 * 1000; // 30 Minutes

// Weather Code Converter
function getWeatherCondition(code) {

    const conditions = {
        0: "Clear Sky",
        1: "Mainly Clear",
        2: "Partly Cloudy",
        3: "Overcast",
        45: "Fog",
        48: "Depositing Rime Fog",
        51: "Light Drizzle",
        53: "Moderate Drizzle",
        55: "Dense Drizzle",
        61: "Slight Rain",
        63: "Moderate Rain",
        65: "Heavy Rain",
        71: "Slight Snow",
        73: "Moderate Snow",
        75: "Heavy Snow",
        80: "Rain Showers",
        81: "Moderate Rain Showers",
        82: "Heavy Rain Showers",
        95: "Thunderstorm",
        96: "Thunderstorm with Hail",
        99: "Heavy Thunderstorm"
    };

    return conditions[code] || "Unknown Weather";
}

//aqi
function getAirQualityStatus(aqi) {
    if (aqi == null) return "N/A";
    if (aqi <= 40) return "Very Clear";
    if (aqi <= 80) return "Clear";
    if (aqi <= 150) return "Good";
    if (aqi <= 200) return "Unhealthy";
    if (aqi <= 300) return "Very Unhealthy";

    return "Hazardous";
}

// Weather Image Converter
function getWeatherIcon(code) {
    if (code <= 1) return "sunny.png";
    if (code === 2) return "partly-cloudy.png";
    if ([3, 45, 48].includes(code)) return "cloudy.png";
    if (code >= 51 && code <= 82) return "rainy.png";
    if (code >= 95) return "thunderstorm.png";

    return "cloudy.png";
}

// Display Weather Data
function displayWeather(data) {

    const weather = data.weather;
    const current = weather.current;

    // Show Hourly Forecast
    displayHourlyForecast(weather);

    // Display Forecast
    displayForecast(weather);


    // Current Date
    currentDate.innerText = new Date().toLocaleDateString(
        "en-IN",
        {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        }
    );

    // Temperature
    temperature.innerText = `${Math.round(current.temperature_2m)}°C`;

    // Weather Condition
    weatherCondition.innerText = getWeatherCondition(
        current.weather_code
    );

    // City Name
    city.innerText = data.city.name;
    $("city-name").innerText = data.city.name;

    // Country Name
    $("country-name").innerText = data.city.country || "N/A";

    // Feels Like
    feel_like.innerText =
        `${Math.round(current.apparent_temperature)}°C`;

    // Wind Speed
    windSpeed.innerText =
        `${current.wind_speed_10m} km/h`;

    // Rain / Precipitation
    rainAmount.innerText =
        `${current.precipitation} mm`;

    // Humidity
    humidity.innerText =
        `${current.relative_humidity_2m}%`;

    // Cloud Cover
    cloudCover.innerText =
        `${current.cloud_cover}%`;

    // Visibility
    const visibility = data.weather.hourly?.visibility?.[0];

    $("visibility").innerText = visibility !== undefined
        ? `${(visibility / 1000).toFixed(1)} km`
        : "N/A";

    // Pressure
    $("pressure").innerText =
        `${current.pressure_msl} hPa`;

    // Air Quality
    const aqi = data.airQuality?.current?.us_aqi;
    const statusBadge = $("air-quality-status");

    if (aqi !== undefined && aqi !== null) {

        air_quality.innerText = Math.round(aqi);

        const status = getAirQualityStatus(aqi);

        statusBadge.innerText = status;

        statusBadge.classList.remove("unhealthy", "good");

        if (aqi > 150) {
            statusBadge.classList.add("unhealthy");
        } else {
            statusBadge.classList.add("good");
        }
    }

    // Show Weather Image
    weather_img.src = `assets/images/${getWeatherIcon(current.weather_code)}`;

    // Sunrise & Sunset
    const daily = weather.daily;

    if (daily) {

        // Convert time into readable format
        const sunriseTime = new Date(daily.sunrise[0]);
        const sunsetTime = new Date(daily.sunset[0]);

        $("sunrise").innerText = sunriseTime.toLocaleTimeString(
            "en-IN",
            { hour: "2-digit", minute: "2-digit" }
        );

        $("sunset").innerText = sunsetTime.toLocaleTimeString(
            "en-IN",
            { hour: "2-digit", minute: "2-digit" }
        );
    }
}

// Get Cached Weather
function getCache(cityName) {

    const key = `skylume_weather_${cityName.toLowerCase()}`;

    try {
        const savedData = localStorage.getItem(key);

        return savedData ? JSON.parse(savedData) : null;

    } catch (error) {
        console.error("Cache Read Error:", error);
        return null;
    }
}


// Save Weather Cache
function saveCache(cityName, data) {

    const key = `skylume_weather_${cityName.toLowerCase()}`;

    const cacheData = {
        timestamp: Date.now(),
        data: data
    };

    try {
        localStorage.setItem(key, JSON.stringify(cacheData));

    } catch (error) {
        console.error("Cache Save Error:", error);
    }
}

// Main Weather Function
async function checkWeather(cityName) {

    if (!cityName) {
        alert("Please enter a city name");
        return;
    }

    const normalizedCity = cityName.trim().toLowerCase();

    // Step 1: Check Cache
    const cachedData = getCache(normalizedCity);

    if (cachedData) {

        const cacheAge = Date.now() - cachedData.timestamp;

        // Cache Valid
        if (cacheAge < CACHE_TIME) {

            console.log("Weather loaded from Cache");

            displayWeather(cachedData.data);
            return;
        }
    }

    try {

        // Step 2: Get City Coordinates
        const geoURL =
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`;

        const geoResponse = await fetch(geoURL);

        if (!geoResponse.ok) {
            throw new Error(`Geocoding Error: ${geoResponse.status}`);
        }

        const geoData = await geoResponse.json();

        if (!geoData.results || geoData.results.length === 0) {
            throw new Error("City not found");
        }

        const cityData = geoData.results[0];

        // Step 3: Get Weather Data
        const weatherURL =
            `https://api.open-meteo.com/v1/forecast?latitude=${cityData.latitude}&longitude=${cityData.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,cloud_cover,pressure_msl,wind_speed_10m,weather_code&hourly=visibility,temperature_2m,weather_code&temperature_unit=celsius&wind_speed_unit=kmh&timezone=auto&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&forecast_days=3`;

        const weatherResponse = await fetch(weatherURL);

        if (!weatherResponse.ok) {
            throw new Error(`Weather API Error: ${weatherResponse.status}`);
        }

        const weatherData = await weatherResponse.json();

        // Step 4: Get Air Quality
        const airURL =
            `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${cityData.latitude}&longitude=${cityData.longitude}&current=us_aqi`;

        let airData = null;

        try {

            const airResponse = await fetch(airURL);

            if (airResponse.ok) {
                airData = await airResponse.json();
            }

        } catch (error) {
            console.log("Air Quality unavailable:", error);
        }

        // Step 5: Combine Data
        const finalData = {
            city: {
                name: cityData.name,
                country: cityData.country
            },
            weather: weatherData,
            airQuality: airData
        };

        // Step 6: Save Cache
        saveCache(normalizedCity, finalData);

        displayWeather(finalData);

    } catch (error) {


        // Step 8: Show Expired Cache if API Fails
        if (cachedData) {

            console.log("Showing old cached weather data");

            displayWeather(cachedData.data);

            alert("Showing saved weather data. Live update is unavailable.");

        } else {

            alert(error.message);
        }
    }
}

// Favorite Cities
async function loadFavoriteCities() {

    const favoriteCities = [
        {
            name: "New York",
            country: "United States",
            latitude: 40.7128,
            longitude: -74.0060,
            className: "city--ny"
        },
        {
            name: "Tokyo",
            country: "Japan",
            latitude: 35.6762,
            longitude: 139.6503,
            className: "city--tk"
        },
        {
            name: "Toronto",
            country: "Canada",
            latitude: 43.6532,
            longitude: -79.3832,
            className: "city--ca"
        }
    ];

    const container = $("favorite-cities");

    await Promise.all(
        favoriteCities.map(async (item) => {

            const card = container.querySelector(
                `.${item.className}`
            );

            const key = `skylume_favorite_${item.name.toLowerCase()}`;

            let weatherData = null;

            try {

                // Check Cache
                const saved = localStorage.getItem(key);

                if (saved) {

                    const cached = JSON.parse(saved);

                    const cacheAge = Date.now() - cached.timestamp;

                    if (cacheAge < CACHE_TIME) {

                        weatherData = cached.data;

                        console.log(item.name + " loaded from Cache");

                    }
                }

                // Fetch API if Cache Expired
                if (!weatherData) {

                    const url =
                        `https://api.open-meteo.com/v1/forecast?latitude=${item.latitude}&longitude=${item.longitude}&current=temperature_2m,weather_code&temperature_unit=celsius`;

                    const response = await fetch(url);

                    if (!response.ok) {
                        throw new Error("Weather API Error");
                    }

                    weatherData = await response.json();

                    // Save Cache
                    localStorage.setItem(
                        key,
                        JSON.stringify({
                            timestamp: Date.now(),
                            data: weatherData
                        })
                    );

                    console.log(item.name + " loaded from API");
                }

            } catch (error) {

                console.error(item.name, error);

                // Use Old Cache if API Fails
                const saved = localStorage.getItem(key);

                if (saved) {
                    weatherData = JSON.parse(saved).data;
                }
            }

            // Display Weather
            if (weatherData) {

                const current = weatherData.current;

                card.querySelector("h3").innerText = item.name;

                card.querySelector("small").innerText =
                    `${item.country} · ${getWeatherCondition(current.weather_code)}`;

                card.querySelector(".t").innerText =
                    `${Math.round(current.temperature_2m)}°C`;

            } else {

                card.querySelector("small").innerText =
                    `${item.country} · Unavailable`;

                card.querySelector(".t").innerText = "--°C";
            }

        })
    );
}

// Display 3-Day Forecast
function displayForecast(weatherData) {

    const forecastContainer = $("weekly-forecast");
    const daily = weatherData.daily;

    forecastContainer.innerHTML = "";

    daily.time.forEach((date, index) => {

        // Day Name
        const dayName = new Date(date + "T00:00:00")
            .toLocaleDateString("en-US", { weekday: "long" });

        // Date
        const formattedDate = new Date(date + "T00:00:00")
            .toLocaleDateString("en-US", { day: "numeric", month: "short" });

        // Temperature
        const maxTemp = Math.round(daily.temperature_2m_max[index]);

        // Weather Icon
        const icon = getWeatherIcon(daily.weather_code[index]);

        // Create Card
        forecastContainer.innerHTML += `
            <article class="card day">
                <img src="assets/images/${icon}" alt="Weather icon">
                <h3>${dayName}</h3>
                <strong>${maxTemp}°C</strong>
                <span class="muted">${formattedDate}</span>
            </article>
        `;
    });
}


// Display Hourly Forecast
function displayHourlyForecast(weatherData) {

    const container = $("hourly-forecast");
    const hourly = weatherData.hourly;

    // Check if hourly data is available
    if (!hourly || !hourly.temperature_2m || !hourly.weather_code) {
        container.innerHTML = "<p>Hourly forecast unavailable</p>";
        return;
    }

    // Find current hour
    let startIndex = hourly.time.findIndex(
        time => time >= weatherData.current.time
    );

    if (startIndex === -1) startIndex = 0;

    // Show next 6 hours
    container.innerHTML = hourly.time
        .slice(startIndex, startIndex + 6)
        .map((time, index) => {

            const i = startIndex + index;

            // Format time
            let hour = Number(time.slice(11, 13));
            const period = hour >= 12 ? "PM" : "AM";

            hour = hour % 12 || 12;

            const timeLabel = `${hour}:00 ${period}`;

            // Get temperature and image
            const temp = Math.round(hourly.temperature_2m[i]);
            const icon = getWeatherIcon(hourly.weather_code[i]);

            return `
                <article class="card slot">
                    <span class="muted">${timeLabel}</span>

                    <img src="assets/images/${icon}"
                         alt="Weather condition">

                    <strong>${temp}°C</strong>
                </article>
            `;

        }).join("");
}


// Search Button
searchBtn.addEventListener("click", () => {
    checkWeather(search.value.trim());
});


// Enter Key
search.addEventListener("keydown", (event) => {

    if (event.key === "Enter") {
        checkWeather(search.value.trim());
    }
});

//default city weather
window.addEventListener("DOMContentLoaded", () => {

    checkWeather("Surat");

    loadFavoriteCities();

});

// Theme Toggle
const themeToggle = $("theme-toggle");

themeToggle.addEventListener("click", (e) => {

    e.preventDefault();

    document.body.classList.toggle("dark-mode");

});