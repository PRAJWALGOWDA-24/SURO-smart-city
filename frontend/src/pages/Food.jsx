import "leaflet/dist/leaflet.css";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import { useEffect, useState, useRef } from "react";
import L from "leaflet";

// FIX ICON
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
});

// ICONS
const truckIcon = L.divIcon({
  html: `<div style="font-size:32px;">🚚</div>`,
  className: "",
});

const restaurantIcon = L.divIcon({
  html: `<div style="font-size:28px;">🍽️</div>`,
  className: "",
});

const getDemandIcon = (d) => {
  let color = "green";
  if (d > 70) color = "red";
  else if (d > 40) color = "orange";

  return new L.Icon({
    iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-${color}.png`,
    shadowUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
    iconSize: [28, 45],
    iconAnchor: [14, 45],
  });
};

export default function Food() {
  const [truckPos, setTruckPos] = useState({ lat: 12.97, lng: 77.59 });
  const [phase, setPhase] = useState("pickup");
  const [index, setIndex] = useState(0);
  const [foodQty, setFoodQty] = useState(0);
  const [msg, setMsg] = useState("");

  const stepRef = useRef(0);

  // 🍽️ RESTAURANTS
  const restaurants = [
    { name: "Empire Restaurant", lat: 12.97, lng: 77.59, food: 80 },
    { name: "Meghana Foods", lat: 12.96, lng: 77.61, food: 60 },
    { name: "Truffles Cafe", lat: 12.94, lng: 77.62, food: 70 },
    { name: "Udupi Grand", lat: 12.98, lng: 77.58, food: 50 },
  ];

  // 🏠 AREAS (with original demand stored)
  const [areas, setAreas] = useState([
    { name: "Relief Center", lat: 12.95, lng: 77.60, demand: 80, original: 80 },
    { name: "Student Hostel", lat: 12.94, lng: 77.59, demand: 60, original: 60 },
    { name: "Orphanage Home", lat: 12.98, lng: 77.63, demand: 75, original: 75 },
    { name: "Slum Community", lat: 12.96, lng: 77.57, demand: 50, original: 50 },
  ]);

  // SORT BY PRIORITY
  const sortedAreas = [...areas].sort((a, b) => b.demand - a.demand);

  const currentRestaurant = restaurants[index % restaurants.length];
  const currentArea = sortedAreas[index % sortedAreas.length];

  // 🚛 MOVEMENT
  useEffect(() => {
    const interval = setInterval(() => {
      const target =
        phase === "pickup"
          ? { lat: currentRestaurant.lat, lng: currentRestaurant.lng }
          : { lat: currentArea.lat, lng: currentArea.lng };

      const totalSteps = 60;
      const progress = stepRef.current / totalSteps;

      const lat = truckPos.lat + (target.lat - truckPos.lat) * progress;
      const lng = truckPos.lng + (target.lng - truckPos.lng) * progress;

      setTruckPos({ lat, lng });

      stepRef.current++;

      if (stepRef.current >= totalSteps) {
        stepRef.current = 0;

        if (phase === "pickup") {
          setFoodQty(currentRestaurant.food);
          setMsg(`Picked ${currentRestaurant.food} meals`);
          setPhase("deliver");
        } else {
          setMsg(`Delivered to ${currentArea.name}`);

          // ✅ SET AREA TO GREEN (0)
          const updated = areas.map((a) =>
            a.name === currentArea.name
              ? { ...a, demand: 0 }
              : a
          );
          setAreas(updated);

          // 🔁 AUTO REFILL AFTER 15 SEC
          setTimeout(() => {
            setAreas((prev) =>
              prev.map((a) =>
                a.name === currentArea.name
                  ? { ...a, demand: a.original }
                  : a
              )
            );
          }, 15000);

          setFoodQty(0);
          setPhase("pickup");
          setIndex((prev) => prev + 1);
        }

        setTimeout(() => setMsg(""), 2000);
      }
    }, 200);

    return () => clearInterval(interval);
  }, [phase, index, areas]);

  return (
    <div className="p-6 bg-slate-900 min-h-screen text-white space-y-4">

      <h2 className="text-2xl font-bold">🍽️ Smart Food Distribution</h2>

      {/* STATUS */}
      <div className="bg-blue-700 p-4 rounded">
        🚚 Phase: {phase} <br />
        📍 Current: {phase === "pickup" ? currentRestaurant.name : currentArea.name} <br />
        🍱 Food: {foodQty}
      </div>

      {msg && <div className="bg-yellow-400 text-black p-2">{msg}</div>}

      {/* MAP */}
      <MapContainer center={[12.97, 77.59]} zoom={12} style={{ height: "400px" }}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

        {/* TRUCK */}
        <Marker position={[truckPos.lat, truckPos.lng]} icon={truckIcon} />

        {/* RESTAURANTS */}
        {restaurants.map((r, i) => (
          <Marker key={i} position={[r.lat, r.lng]} icon={restaurantIcon}>
            <Popup>{r.name} 🍱 {r.food}</Popup>
          </Marker>
        ))}

        {/* AREAS */}
        {areas.map((a, i) => (
          <Marker key={i} position={[a.lat, a.lng]} icon={getDemandIcon(a.demand)}>
            <Popup>{a.name} Demand: {a.demand}%</Popup>
          </Marker>
        ))}

        {/* ROUTE */}
        <Polyline
          positions={[
            [truckPos.lat, truckPos.lng],
            phase === "pickup"
              ? [currentRestaurant.lat, currentRestaurant.lng]
              : [currentArea.lat, currentArea.lng],
          ]}
          color="cyan"
        />
      </MapContainer>

      {/* LEGEND */}
      <div className="bg-[#1e293b] p-4 rounded">
        🔴 High Demand → Immediate delivery <br />
        🟠 Medium → Moderate priority <br />
        🟢 Green → Recently served (auto refill in 15s) <br />
        🍽️ Restaurant → Food source <br />
        🚚 Truck → Pickup → Deliver cycle
      </div>
    </div>
  );
}