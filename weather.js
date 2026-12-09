const cities = {
  서울: [37.5665, 126.9780], 인천: [37.4563, 126.7052],
  수원: [37.2636, 127.0286], 대전: [36.3504, 127.3845],
  대구: [35.8714, 128.6014], 광주: [35.1595, 126.8526],
  부산: [35.1796, 129.0756], 울산: [35.5384, 129.3114],
  제주: [33.4996, 126.5312],
};
const byId = (id) => document.getElementById(id);
const hero = document.querySelector(".hero");
const city = byId("city");
const button = byId("locate");
const status = byId("status");

function condition(code, day = true) {
  if (code === 0) return ["맑음", day ? "☀️" : "🌙", "clear"];
  if (code === 1 || code === 2) return ["구름 조금", day ? "🌤️" : "☁️", "cloud"];
  if (code === 3) return ["흐림", "☁️", "cloud"];
  if (code === 45 || code === 48) return ["안개", "🌫️", "fog"];
  if ([71, 73, 75, 77, 85, 86].includes(code)) return ["눈", "🌨️", "snow"];
  if ([95, 96, 99].includes(code)) return ["뇌우", "⛈️", "storm"];
  if ([56, 57, 66, 67].includes(code)) return ["어는 비", "🌧️", "rain"];
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return ["비", "🌧️", "rain"];
  return ["날씨 정보 없음", "", "unknown"];
}

function formatted(value, unit) {
  return Number.isFinite(value) ? Math.round(value) + unit : "—";
}

function message(value, isError = false) {
  status.textContent = value;
  status.dataset.error = String(isError);
}

function busy(value) {
  button.disabled = value;
  city.disabled = value;
  hero.setAttribute("aria-busy", String(value));
}

function renderForecast(data, label) {
  const {current, daily, hourly} = data;
  if (!Number.isFinite(current?.temperature_2m) || !current.time || !daily || !hourly?.time) {
    throw new Error("Incomplete forecast");
  }
  const from = hourly.time.findIndex((time) => time > current.time);
  const upcoming = document.createDocumentFragment();
  if (from >= 0) {
    for (let index = from; index < Math.min(from + 6, hourly.time.length); index++) {
      const li = document.createElement("li");
      const time = document.createElement("span");
      const icon = document.createElement("span");
      const temp = document.createElement("strong");
      const rain = document.createElement("small");
      time.textContent = hourly.time[index].slice(11);
      const [description, symbol] = condition(hourly.weather_code?.[index], hourly.is_day?.[index] === 1);
      icon.textContent = symbol;
      icon.className = "icon";
      icon.setAttribute("role", "img");
      icon.setAttribute("aria-label", description);
      temp.textContent = formatted(hourly.temperature_2m?.[index], "°");
      rain.textContent = "강수 " + formatted(hourly.precipitation_probability?.[index], "%");
      li.append(time, icon, temp, rain);
      upcoming.append(li);
    }
  }

  const isDay = current.is_day === 1;
  const [description, symbol, theme] = condition(current.weather_code, isDay);
  hero.dataset.sky = isDay ? "day" : "night";
  hero.dataset.weather = theme;
  byId("hero-icon").textContent = symbol;
  byId("place").textContent = label;
  byId("temp").textContent = formatted(current.temperature_2m, "°");
  byId("condition").textContent = description;
  byId("high").textContent = "최고 " + formatted(daily.temperature_2m_max?.[0], "°");
  byId("low").textContent = "최저 " + formatted(daily.temperature_2m_min?.[0], "°");
  byId("feels").textContent = formatted(current.apparent_temperature, "°");
  byId("humidity").textContent = formatted(current.relative_humidity_2m, "%");
  byId("rain").textContent = formatted(daily.precipitation_probability_max?.[0], "%");
  byId("hours").replaceChildren(upcoming);
  byId("empty").hidden = from >= 0;
  byId("empty").classList.toggle("empty", from < 0);
  if (from < 0) byId("empty").textContent = "시간별 예보를 불러오지 못했어요.";
  message(current.time.slice(11) + " 기준");
}

async function showWeather(latitude, longitude, label, useDistrict = false) {
  busy(true);
  message(label + " 날씨를 불러오는 중이에요.");
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: latitude.toFixed(3),
    longitude: longitude.toFixed(3),
    current: "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day",
    hourly: "temperature_2m,precipitation_probability,weather_code,is_day",
    daily: "temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    timezone: "Asia/Seoul",
    forecast_days: "2",
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const [response, district] = await Promise.all([
      fetch(url, {signal: controller.signal}),
      useDistrict ? findDistrict(latitude, longitude) : null,
    ]);
    if (!response.ok) throw new Error("Weather request failed");
    renderForecast(await response.json(), district ?? label);
    city.value = Object.hasOwn(cities, label) ? label : "";
  } catch {
    city.value = Object.hasOwn(cities, byId("place").textContent) ? byId("place").textContent : "";
    if (byId("temp").textContent === "—") byId("condition").textContent = "날씨를 불러오지 못했어요.";
    message(label + " 날씨를 불러오지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.", true);
  } finally {
    clearTimeout(timer);
    busy(false);
  }
}

city.addEventListener("change", () => {
  if (Object.hasOwn(cities, city.value)) showWeather(...cities[city.value], city.value);
});

button.addEventListener("click", () => {
  if (!navigator.geolocation) {
    message("이 브라우저에서 위치를 가져올 수 없어요. 아래에서 도시를 선택해 주세요.", true);
    return;
  }
  busy(true);
  message("휴대폰 위치를 확인하는 중이에요.");
  navigator.geolocation.getCurrentPosition(
    ({coords}) => showWeather(coords.latitude, coords.longitude, "현재 위치", true),
    ({code}) => {
      message(code === 1
        ? "위치 권한을 허용하거나 도시를 선택해 주세요."
        : "현재 위치를 찾지 못했어요. 위치를 켜고 다시 시도하거나 도시를 선택해 주세요.", true);
      busy(false);
    },
    {enableHighAccuracy: true, timeout: 10000, maximumAge: 60000}
  );
});

showWeather(...cities.서울, "서울");


