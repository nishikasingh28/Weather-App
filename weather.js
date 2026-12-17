const getJSON = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error('The weather service didn’t respond. Try again.');
  return res.json();
};

export async function findCity(name) {
  const data = await getJSON(
    `https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(name)}`
  );
  const c = data.results?.[0];
  if (!c) throw new Error(`No city found for “${name}”. Check the spelling.`);
  return { name: c.name, latitude: c.latitude, longitude: c.longitude };
}

export function getForecast({ latitude, longitude }) {
  return getJSON(
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
      '&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto'
  );
}

// WMO weather codes
export function describe(code, isDay = 1) {
  if (code === 0) return { label: 'Clear', icon: isDay ? '☀️' : '🌙', sky: 'clear' };
  if (code <= 2) return { label: 'Partly cloudy', icon: isDay ? '⛅' : '☁️', sky: 'clear' };
  if (code === 3) return { label: 'Overcast', icon: '☁️', sky: 'grey' };
  if (code <= 48) return { label: 'Fog', icon: '🌫️', sky: 'grey' };
  if (code <= 67) return { label: 'Rain', icon: '🌧️', sky: 'rain' };
  if (code <= 77) return { label: 'Snow', icon: '❄️', sky: 'grey' };
  if (code <= 82) return { label: 'Showers', icon: '🌦️', sky: 'rain' };
  if (code <= 86) return { label: 'Snow showers', icon: '🌨️', sky: 'grey' };
  return { label: 'Thunderstorm', icon: '⛈️', sky: 'rain' };
}