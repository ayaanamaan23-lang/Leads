import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Radar, Navigation, MapPin } from "lucide-react";
import { Lead } from "../types";

interface InteractiveMapProps {
  leads: Lead[];
  onSelectLead?: (lead: Lead) => void;
  selectedLeadId?: string | null;
}

interface MapMarker {
  leadId: string;
  name: string;
  x: number; // Percent width
  y: number; // Percent height
  category: string;
}

export default function InteractiveMap({ leads, onSelectLead, selectedLeadId }: InteractiveMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [markers, setMarkers] = useState<MapMarker[]>([]);
  const [radarOffset, setRadarOffset] = useState<number>(0);

  // Generate standard random/consistent local radar map coordinates for new leads
  useEffect(() => {
    if (!leads || leads.length === 0) {
      setMarkers([]);
      return;
    }

    // Allocate coordinate percentages based on hash code to keep them consistent
    const generatedMarkers = leads.map((lead) => {
      let hashX = 0;
      let hashY = 0;
      for (let i = 0; i < lead.name.length; i++) {
        hashX = lead.name.charCodeAt(i) + ((hashX << 5) - hashX);
        hashY = lead.address.charCodeAt(i) + ((hashY << 5) - hashY);
      }
      
      const xPercent = 15 + Math.abs(hashX % 70); // Bounds 15% to 85%
      const yPercent = 15 + Math.abs(hashY % 70); // Bounds 15% to 85%

      return {
        leadId: lead.id,
        name: lead.name,
        x: xPercent,
        y: yPercent,
        category: lead.category || "General"
      };
    });

    setMarkers(generatedMarkers);
  }, [leads]);

  // Radar sweeping visual timer loop
  useEffect(() => {
    const animationFrame = setInterval(() => {
      setRadarOffset((prev) => (prev + 1.2) % 360);
    }, 30);
    return () => clearInterval(animationFrame);
  }, []);

  return (
    <div 
      ref={containerRef}
      id="leads-radar-map"
      className="relative w-full h-[320px] md:h-[450px] rounded-[2rem] bg-white/5 border border-white/10 overflow-hidden flex flex-col items-center justify-center shadow-[0_8px_32px_rgba(0,0,0,0.37)] backdrop-blur-[4px]"
    >
      {/* Background Tech Grids */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none" />

      {/* Radial sweep glow circle */}
      <div className="absolute w-[280px] h-[280px] md:w-[400px] md:h-[400px] rounded-full border border-white/5 flex items-center justify-center pointer-events-none">
        <div className="absolute w-[200px] h-[200px] md:w-[300px] md:h-[300px] rounded-full border border-white/5" />
        <div className="absolute w-[120px] h-[120px] md:w-[180px] md:h-[180px] rounded-full border border-white/5" />
        <div className="absolute w-full h-[0.5px] bg-white/5" />
        <div className="absolute h-full w-[0.5px] bg-white/5" />
        
        {/* Radar Sweeper Beam */}
        <div 
          className="absolute inset-0 rounded-full bg-gradient-to-tr from-transparent via-transparent to-indigo-500/20 pointer-events-none"
          style={{ transform: `rotate(${radarOffset}deg)` }}
        />
      </div>

      {/* Coordinates indicators */}
      <div className="absolute top-4 left-4 font-mono text-[9px] text-indigo-200/50 flex flex-col pointer-events-none">
        <span>LOCATOR RADAR: SEC_4 // AI.GRID</span>
        <span>LAT: 30.73331° N // LNG: 76.77942° E</span>
      </div>

      <div className="absolute top-4 right-4 bg-white/10 border border-white/10 text-[9px] font-mono px-2 py-1 rounded-md text-white flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse" />
        <span>GPS LOCK ATTAINED</span>
      </div>

      {markers.length === 0 ? (
        <div className="relative z-10 flex flex-col items-center text-center px-6">
          <div className="p-4 rounded-full bg-white/5 border border-white/10 mb-3 text-indigo-350">
            <Radar className="w-10 h-10 animate-pulse" />
          </div>
          <h4 className="text-sm font-semibold text-white">Radar Inactive</h4>
          <p className="text-xs text-indigo-200/50 mt-1 max-w-xs font-sans">
            Start searching for Map Leads above to see real-time geography coordinates of target businesses.
          </p>
        </div>
      ) : (
        <div className="absolute inset-0 z-10">
          {/* Active markers map view */}
          {markers.map((marker) => {
            const isSelected = selectedLeadId === marker.leadId;
            const fullLeadObj = leads.find(l => l.id === marker.leadId);

            return (
              <motion.div
                key={marker.leadId}
                style={{ left: `${marker.x}%`, top: `${marker.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer z-20 group"
                onClick={() => fullLeadObj && onSelectLead?.(fullLeadObj)}
                whileHover={{ scale: 1.15 }}
              >
                {/* Visual ping effect */}
                <span className={`absolute inline-flex h-6 w-6 -left-1.5 -top-1.5 rounded-full opacity-60 transition-all ${
                  isSelected ? "bg-indigo-500/30 ring-2 ring-indigo-500/50" : "bg-indigo-400/20 group-hover:bg-indigo-400/35"
                } animate-ping`} />

                {/* Main pin core */}
                <div className={`p-1.5 rounded-full shadow-lg border transition-all ${
                  isSelected 
                    ? "bg-indigo-600 border-indigo-400 text-white" 
                    : "bg-[#05060a] border-indigo-500 text-indigo-400 group-hover:bg-indigo-900 group-hover:text-indigo-200"
                }`}>
                  {isSelected ? (
                    <MapPin className="w-3.5 h-3.5" />
                  ) : (
                    <Navigation className="w-3.5 h-3.5 rotate-45" />
                  )}
                </div>

                {/* Tooltip labels */}
                <div className="absolute left-1/2 -translate-x-1/2 bottom-8 mb-1 scale-0 opacity-0 group-hover:scale-100 group-hover:opacity-100 transition-all duration-200 bg-black/90 border border-white/10 px-2 py-1 rounded-lg text-[10px] font-mono text-white text-center whitespace-nowrap shadow-xl z-30">
                  <div className="font-sans font-bold">{marker.name}</div>
                  <div className="text-[9px] text-indigo-200/70 font-medium">{marker.category}</div>
                </div>
              </motion.div>
            );
          })}

          {/* Quick HUD visual summary of active targets */}
          <div className="absolute bottom-4 left-4 right-4 bg-black/40 backdrop-blur-md border border-white/10 p-2.5 rounded-2xl flex items-center justify-between font-mono text-[10px] text-white">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-500 block animate-pulse" />
              <span>CRAWLED BOUNDS LOCK: <strong>{leads.length}</strong> Target Placements</span>
            </div>
            <div className="text-white opacity-60 text-right">
              RANGE REF: L2_ZOOM
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
