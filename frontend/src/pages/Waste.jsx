import { useEffect, useState } from "react";

export default function Waste() {
  const [bins, setBins] = useState([]);

  useEffect(() => {
    const stored = localStorage.getItem("bins");
    if (stored) {
      setBins(JSON.parse(stored));
    }
  }, []);

  const getColor = (fill) => {
    if (fill > 80) return "red";
    if (fill > 60) return "orange";
    return "green";
  };

  return (
    <div className="p-6 bg-slate-900 min-h-screen text-white">

      <h2 className="text-xl font-bold mb-4">🗑 Waste Management</h2>

      <div className="grid grid-cols-3 gap-4">
        {bins.map((b, i) => (
          <div key={i} className="bg-[#1e293b] p-4 rounded">
            <h3 className="font-bold">{b.zone}</h3>
            <p>Fill: {b.current_fill_pct}%</p>

            <div className="w-full bg-gray-700 h-3 rounded mt-2">
              <div
                className={`h-3 rounded`}
                style={{
                  width: `${b.current_fill_pct}%`,
                  background:
                    getColor(b.current_fill_pct) === "red"
                      ? "red"
                      : getColor(b.current_fill_pct) === "orange"
                      ? "orange"
                      : "green",
                }}
              ></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}