import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator, Pressable, RefreshControl, ScrollView,
  StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as Location from 'expo-location';
import { describe, findCity, getForecast } from './weather';

const SKIES = { clear: '#1565B8', grey: '#52667A', rain: '#2F4A63', night: '#17213F' };
const FALLBACK = { name: 'London', latitude: 51.5072, longitude: -0.1276 };

export default function App() {
  const [place, setPlace] = useState(null);
  const [data, setData] = useState(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [unit, setUnit] = useState('C');

  const load = useCallback(async (next) => {
    setLoading(true);
    setError('');
    try {
      const forecast = await getForecast(next);
      setPlace(next);
      setData(forecast);
    } catch (e) {
      setPlace((p) => p ?? next);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const useMyLocation = useCallback(async () => {
    setLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') throw new Error('denied');
      const { coords } = await Location.getCurrentPositionAsync({});
      const [geo] = await Location.reverseGeocodeAsync(coords).catch(() => []);
      await load({ ...coords, name: geo?.city ?? 'My location' });
    } catch {
      await load(FALLBACK);
      setError('Location unavailable, so this is London. Search for your city above.');
    }
  }, [load]);

  useEffect(() => { useMyLocation(); }, [useMyLocation]);

  const search = async () => {
    if (!query.trim()) return;
    try {
      const city = await findCity(query.trim());
      setQuery('');
      await load(city);
    } catch (e) {
      setError(e.message);
    }
  };

  const t = (c) => Math.round(unit === 'C' ? c : (c * 9) / 5 + 32);
  const now = data?.current;
  const info = now && describe(now.weather_code, now.is_day);
  const sky = SKIES[now ? (now.is_day ? info.sky : 'night') : 'clear'];
  const days = data?.daily;
  const weekMin = days && Math.min(...days.temperature_2m_min);
  const span = days && Math.max(...days.temperature_2m_max) - weekMin || 1;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[s.screen, { backgroundColor: sky }]}>
        <StatusBar style="light" />
        <View style={s.row}>
          <TextInput
            style={s.input} value={query} onChangeText={setQuery}
            onSubmitEditing={search} returnKeyType="search"
            placeholder="Search city" placeholderTextColor="#ffffffaa"
          />
          <Pressable style={s.button} onPress={useMyLocation} accessibilityLabel="Use my location">
            <Text style={s.text}>📍</Text>
          </Pressable>
          <Pressable style={s.button} onPress={() => setUnit(unit === 'C' ? 'F' : 'C')} accessibilityLabel="Change units">
            <Text style={s.text}>°{unit}</Text>
          </Pressable>
        </View>

        <ScrollView
          refreshControl={
            <RefreshControl refreshing={loading && !!data} tintColor="#fff" onRefresh={() => load(place)} />
          }
        >
          {!!error && <Text style={s.error}>{error}</Text>}
          {!data && loading && <ActivityIndicator color="#fff" size="large" style={{ marginTop: 80 }} />}
          {!data && !loading && !!place && (
            <Pressable style={s.button} onPress={() => load(place)}>
              <Text style={s.text}>Try again</Text>
            </Pressable>
          )}

          {data && (
            <>
              <View style={s.hero}>
                <Text style={s.city}>{place.name}</Text>
                <Text style={s.temp}>{t(now.temperature_2m)}°</Text>
                <Text style={s.city}>{info.icon} {info.label}</Text>
                <Text style={s.text}>Feels like {t(now.apparent_temperature)}°</Text>
                <Text style={s.text}>
                  Humidity {now.relative_humidity_2m}%, wind {Math.round(now.wind_speed_10m)} km/h
                </Text>
              </View>

              {days.time.map((date, i) => {
                const min = days.temperature_2m_min[i];
                const max = days.temperature_2m_max[i];
                return (
                  <View key={date} style={s.day}>
                    <Text style={[s.text, { width: 52 }]}>
                      {i === 0 ? 'Today' : new Date(`${date}T12:00`).toLocaleDateString('en', { weekday: 'short' })}
                    </Text>
                    <Text style={s.text}>{describe(days.weather_code[i]).icon}</Text>
                    <Text style={[s.text, s.num]}>{t(min)}°</Text>
                    <View style={s.track}>
                      <View style={[s.bar, {
                        left: `${((min - weekMin) / span) * 100}%`,
                        width: `${((max - min) / span) * 100}%`,
                      }]} />
                    </View>
                    <Text style={[s.text, s.num]}>{t(max)}°</Text>
                  </View>
                );
              })}
              <Text style={s.credit}>Weather data by Open-Meteo.com</Text>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 20 },
  row: { flexDirection: 'row', gap: 8, paddingVertical: 12 },
  input: { flex: 1, backgroundColor: '#ffffff22', borderRadius: 12, paddingHorizontal: 14, height: 44, color: '#fff', fontSize: 16 },
  button: { minWidth: 44, height: 44, borderRadius: 12, backgroundColor: '#ffffff22', alignItems: 'center', justifyContent: 'center' },
  text: { color: '#fff', fontSize: 16 },
  error: { color: '#FFE08A', fontSize: 15, marginVertical: 8 },
  hero: { paddingVertical: 32 },
  city: { color: '#fff', fontSize: 26, fontWeight: '600' },
  temp: { color: '#fff', fontSize: 128, fontWeight: '200', letterSpacing: -6 },
  day: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  num: { width: 40, textAlign: 'right' },
  track: { flex: 1, height: 6, borderRadius: 3, backgroundColor: '#ffffff22' },
  bar: { position: 'absolute', height: 6, borderRadius: 3, backgroundColor: '#FFC857' },
  credit: { color: '#ffffffaa', fontSize: 12, marginVertical: 20 },
});