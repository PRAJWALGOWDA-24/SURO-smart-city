import "leaflet/dist/leaflet.css";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { useEffect, useState, useRef } from "react";
import L from "leaflet";

// FIX MARKER BUG
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
});

export default function Transport() {
  const [bins, setBins] = useState([]);
  const [driverPos, setDriverPos] = useState({ lat: 12.9716, lng: 77.5946 });
  const [target, setTarget] = useState(null);
  const [eta, setEta] = useState(0);
  const [msg, setMsg] = useState("");

  const stepRef = useRef(0);
  const startRef = useRef({ lat: 12.9716, lng: 77.5946 });

  const locations = {
    "Downtown Core": { lat: 12.9716, lng: 77.5946 },
    "Residential Zone A": { lat: 12.9352, lng: 77.6245 },
    "Shopping District": { lat: 12.9762, lng: 77.6033 },
    "Industrial Park": { lat: 13.0827, lng: 77.5877 },
    "Park & Recreation": { lat: 12.9507, lng: 77.5848 },
    "Transit Hub": { lat: 12.9784, lng: 77.6408 },
  };

  // 🔥 INITIAL DATA
  const initialBins = [
    { zone: "Downtown Core", current_fill_pct: 92 },
    { zone: "Residential Zone A", current_fill_pct: 65 },
    { zone: "Shopping District", current_fill_pct: 88 },
    { zone: "Industrial Park", current_fill_pct: 45 },
    { zone: "Park & Recreation", current_fill_pct: 72 },
    { zone: "Transit Hub", current_fill_pct: 81 },
  ];

  // LOAD
  useEffect(() => {
    const stored = localStorage.getItem("bins");
    if (stored) setBins(JSON.parse(stored));
    else setBins(initialBins);
  }, []);

  // SAVE
  useEffect(() => {
    if (bins.length > 0) {
      localStorage.setItem("bins", JSON.stringify(bins));
    }
  }, [bins]);

  // 🔥 AUTO REFILL (EVERY 8 SECONDS)
  useEffect(() => {
    const refill = setInterval(() => {
      setBins((prev) =>
        prev.map((b) => ({
          ...b,
          current_fill_pct: Math.min(
            100,
            b.current_fill_pct + Math.floor(Math.random() * 10 + 5)
          ),
        }))
      );
    }, 8000);

    return () => clearInterval(refill);
  }, []);

  // 🔥 PICK NEXT TARGET (PRIORITY)
  useEffect(() => {
    if (bins.length === 0) return;

    const sorted = [...bins].sort(
      (a, b) => b.current_fill_pct - a.current_fill_pct
    );

    const next = sorted.find((b) => b.current_fill_pct > 0);
    setTarget(next || null);
  }, [bins]);

  // ICONS
  const truckIcon = L.divIcon({
    html: `<div style="font-size:28px;">🚛</div>`,
    className: "",
  });

  const getIcon = (fill) => {
    let color = "green";
    if (fill > 80) color = "red";
    else if (fill > 60) color = "orange";

    return new L.Icon({
      iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-${color}.png`,
      shadowUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
      iconSize: [25, 41],
      iconAnchor: [12, 41],
    });
  };

  // 🚛 MOVEMENT
  useEffect(() => {
    if (!target) return;

    const interval = setInterval(() => {
      const start = startRef.current;
      const end = locations[target.zone];

      const total = 80;
      const progress = stepRef.current / total;

      const lat = start.lat + (end.lat - start.lat) * progress;
      const lng = start.lng + (end.lng - start.lng) * progress;

      setDriverPos({ lat, lng });
      setEta(Math.floor((total - stepRef.current) / 2));

      stepRef.current++;

      if (stepRef.current >= total) {
        stepRef.current = 0;

        // mark collected
        const updated = bins.map((b) =>
          b.zone === target.zone
            ? { ...b, current_fill_pct: 0 }
            : b
        );

        setBins(updated);

        setMsg(`🚛 Collected ${target.zone}`);
        setTimeout(() => setMsg(""), 2000);

        startRef.current = end;
      }
    }, 150);

    return () => clearInterval(interval);
  }, [target]);

  // 🔴 RESET BUTTON
  const handleReset = () => {
    localStorage.removeItem("bins");
    setBins(initialBins);
    setDriverPos({ lat: 12.9716, lng: 77.5946 });
    startRef.current = { lat: 12.9716, lng: 77.5946 };
    stepRef.current = 0;
  };

  return (
    <div className="p-6 bg-slate-900 min-h-screen text-white space-y-4">

      <h2 className="text-xl font-bold">🚛 Transport Optimization</h2>

      {/* RESET BUTTON */}
      <button
        onClick={handleReset}
        className="bg-red-600 px-4 py-2 rounded"
      >
        🔄 Reset Simulation
      </button>

      {target && (
        <div className="bg-green-700 p-3 rounded">
          Next: {target.zone} ({target.current_fill_pct}%)
          <div>ETA: {eta}s</div>
        </div>
      )}

      {msg && (
        <div className="bg-yellow-400 text-black p-2 rounded">
          {msg}
        </div>
      )}

      <MapContainer center={[12.97, 77.59]} zoom={12} style={{ height: "400px" }}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

        <Marker position={[driverPos.lat, driverPos.lng]} icon={truckIcon} />

        {bins.map((b, i) => (
          <Marker
            key={i}
            position={[locations[b.zone].lat, locations[b.zone].lng]}
            icon={getIcon(b.current_fill_pct)}
          >
            <Popup>{b.zone} ({b.current_fill_pct}%)</Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* GUIDE */}
    <div className="bg-[#1e293b] p-4 rounded text-sm leading-relaxed">
  <h3 className="text-sky-400 font-semibold mb-2">🗑️ Smart Bin Priority System</h3>

  <p>🔴 <b>High Priority (80%+)</b> → Risk of overflow, assigned for immediate pickup</p>
  <p>🟠 <b>Medium Priority (60–80%)</b> → Monitored and scheduled efficiently</p>
  <p>🟢 <b>Low Priority (&lt;60%)</b> → Stable condition, no action required</p>
</div>
    </div>
  );
}