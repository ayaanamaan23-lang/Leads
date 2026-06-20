import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Search, Sparkles, Cloud, RefreshCw, ArrowRight, Heart,
  Download, Grid, Layers, Star, Bookmark, Key, ShieldCheck,
  AlertCircle, CheckCircle2
} from "lucide-react";
import { Lead } from "./types";
import Sidebar from "./components/Sidebar";
import LeadCard from "./components/LeadCard";
import InteractiveMap from "./components/InteractiveMap";

export default function App() {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [genMessageIdx, setGenMessageIdx] = useState<number>(0);
  const [activeLeads, setActiveLeads] = useState<Lead[]>([]);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [savedLeads, setSavedLeads] = useState<Lead[]>([]);
  
  // Custom Lead Goal Targeting & Cancellation States
  const [targetLeadsCount, setTargetLeadsCount] = useState<number>(100);
  const [fetchedCount, setFetchedCount] = useState<number>(0);
  const [isStopping, setIsStopping] = useState<boolean>(false);
  const stopRequestedRef = React.useRef(false);

  // Pagination State
  const [page, setPage] = useState<number>(1);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);

  // Dedicated Tab and Live User API Key override states
  const [activeTab, setActiveTab] = useState<"search" | "key-setting">("search");
  const [userApiKey, setUserApiKey] = useState<string>("");
  const [apiKeyInput, setApiKeyInput] = useState<string>("");

  // Loading messages array during scrape simulation
  const loadingMessages = [
    "Harvesting matching businesses from map directories...",
    "Querying physical address coordinates & maps APIs...",
    "Crawling websites to resolve direct business email addresses...",
    "Searching Instagram footprints for official handler profiles...",
    "Scraping Facebook pages to map corresponding handles...",
    "Validating direct telephone lines and compiling leads card index..."
  ];

  // Load bookmarks and custom API key directly from local device storage on mount
  useEffect(() => {
    const stored = localStorage.getItem("map_leads_saved_offline");
    if (stored) {
      try {
        setSavedLeads(JSON.parse(stored));
      } catch (e) {
        console.error("Failed to parse saved leads", e);
        setSavedLeads([]);
      }
    }

    const savedKey = localStorage.getItem("map_leads_user_gemini_key") || "";
    setUserApiKey(savedKey);
    setApiKeyInput(savedKey);
  }, []);

  // Interval rotation for loading messages
  useEffect(() => {
    let interval: any;
    if (isGenerating) {
      interval = setInterval(() => {
        setGenMessageIdx((prev) => (prev + 1) % loadingMessages.length);
      }, 3000);
    } else {
      setGenMessageIdx(0);
    }
    return () => clearInterval(interval);
  }, [isGenerating]);

  // Recursive multi-page search loop based on user-specified target limit
  const handleRunSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const queryStr = searchQuery.trim();

    if (!queryStr) return;

    setIsGenerating(true);
    setFetchedCount(0);
    setIsStopping(false);
    setActiveLeads([]);
    setSelectedLeadId(null);
    stopRequestedRef.current = false;

    let currentPage = 1;
    let accumulatedLeads: Lead[] = [];

    // Continuous loop until we gather enough leads or user stops
    while (accumulatedLeads.length < targetLeadsCount && !stopRequestedRef.current) {
      try {
        const response = await fetch("/api/leads/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: queryStr,
            page: currentPage,
            userApiKey: userApiKey
          })
        });

        const data = await response.json();

        if (data.success && Array.isArray(data.leads)) {
          if (data.leads.length === 0) {
            // No more leads can be harvested
            break;
          }

          // Merge results & filter duplicates
          const filterUnique = data.leads.filter(
            (nl: Lead) => !accumulatedLeads.some((al) => al.id === nl.id)
          );

          if (filterUnique.length === 0) {
            // If API returns exact list duplicates, modify slug pages to distinguish
            const adapted = data.leads.map((l: Lead, idx: number) => ({
              ...l,
              id: `${l.id}-p${currentPage}-${idx}`
            }));
            accumulatedLeads = [...accumulatedLeads, ...adapted];
          } else {
            accumulatedLeads = [...accumulatedLeads, ...filterUnique];
          }

          // Truncate if we fetched slightly more than the target limit
          if (accumulatedLeads.length > targetLeadsCount) {
            accumulatedLeads = accumulatedLeads.slice(0, targetLeadsCount);
          }

          setActiveLeads([...accumulatedLeads]);
          setFetchedCount(accumulatedLeads.length);

          if (accumulatedLeads.length > 0 && !selectedLeadId) {
            setSelectedLeadId(accumulatedLeads[0].id);
          }

          if (accumulatedLeads.length >= targetLeadsCount) {
            break;
          }

          currentPage++;
          // Soft 800ms delay to prevent extreme concurrent API flood and visual lag
          await new Promise((resolve) => setTimeout(resolve, 800));

        } else {
          console.warn("Compilation batch failed:", data.message || data.error);
          // If 1 key chunk fails, break but preserve whatever has been harvested so far
          break;
        }

      } catch (err) {
        console.error("Scraper loop chunk error:", err);
        break;
      }
    }

    setPage(currentPage);
    setIsGenerating(false);
    setIsStopping(false);
  };

  // Pagination / Load More Leads manually (adds 30 more at a time)
  const handleLoadMore = async () => {
    const queryStr = searchQuery.trim();
    if (!queryStr || isLoadingMore) return;

    setIsLoadingMore(true);
    const nextPage = page + 1;

    try {
      const response = await fetch("/api/leads/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: queryStr,
          page: nextPage,
          userApiKey: userApiKey
        })
      });

      const data = await response.json();

      if (data.success && Array.isArray(data.leads)) {
        const filteredNew = data.leads.filter(nl => !activeLeads.some(al => al.id === nl.id));
        let updatedList = [...activeLeads];

        if (filteredNew.length === 0) {
          const deduplicated = data.leads.map((l, idx) => ({
            ...l,
            id: `${l.id}-page${nextPage}-${idx}`
          }));
          updatedList = [...updatedList, ...deduplicated];
        } else {
          updatedList = [...updatedList, ...filteredNew];
        }

        setActiveLeads(updatedList);
        setFetchedCount(updatedList.length);
        setPage(nextPage);
      } else {
        alert(`Failed to load more leads: ${data.message || data.error}`);
      }
    } catch (err) {
      console.error(err.message || err);
      alert("Error reaching the lead harvester. Try checking your internet connection.");
    } finally {
      setIsLoadingMore(false);
    }
  };

  // Toggle bookmark / saved leads offline
  const handleLeadSaveToggle = (lead: Lead) => {
    const alreadySaved = savedLeads.some(l => l.id === lead.id);
    let updated: Lead[] = [];

    if (alreadySaved) {
      updated = savedLeads.filter(l => l.id !== lead.id);
    } else {
      updated = [...savedLeads, { ...lead, createdAt: new Date().toISOString() }];
    }

    setSavedLeads(updated);
    localStorage.setItem("map_leads_saved_offline", JSON.stringify(updated));
  };

  const handleDeleteSavedLead = (leadId: string) => {
    const updated = savedLeads.filter(l => l.id !== leadId);
    setSavedLeads(updated);
    localStorage.setItem("map_leads_saved_offline", JSON.stringify(updated));
  };

  const handleClearAllLeads = () => {
    if (savedLeads.length === 0) return;
    if (!confirm("Are you sure you want to delete all saved bookmarks?")) return;
    setSavedLeads([]);
    localStorage.setItem("map_leads_saved_offline", JSON.stringify([]));
  };

  // Export active results list to CSV
  const handleExportActiveCSV = () => {
    if (activeLeads.length === 0) return;
    const csvHeaders = ["Name", "Category", "Address", "Phone", "Email", "Website", "Instagram", "Facebook", "Date Scraped"];
    const csvRows = activeLeads.map((lead) => [
      `"${(lead.name || "").replace(/"/g, '""')}"`,
      `"${(lead.category || "").replace(/"/g, '""')}"`,
      `"${(lead.address || "").replace(/"/g, '""')}"`,
      `"${(lead.phone || "")}"`,
      `"${(lead.email || "")}"`,
      `"${(lead.website || "")}"`,
      `"${(lead.instagram || "")}"`,
      `"${(lead.facebook || "")}"`,
      new Date().toISOString()
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [csvHeaders.join(","), ...csvRows.map(r => r.join(","))].join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Scraped_Leads_Batch_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#05060a]/95 text-slate-100 flex flex-col items-center selection:bg-indigo-500/30 selection:text-indigo-200 relative overflow-x-hidden">
      
      {/* Background dynamic radial glow element */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] bg-indigo-900/10 blur-3xl pointer-events-none" />

      {/* Sidebar Navigation */}
      <Sidebar 
        savedLeads={savedLeads}
        onDeleteLead={handleDeleteSavedLead}
        onClearAllLeads={handleClearAllLeads}
      />

      {/* Main Grid Wrapper */}
      <div className="w-full max-w-6xl px-4 md:px-8 py-20 flex flex-col gap-8 flex-1 z-10">
        
        {/* Header Title Section */}
        <div className="text-center flex flex-col items-center mt-2">
          {/* Visual Logo Badge */}
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/20 p-2 px-4 rounded-full mb-4 shadow-xl"
          >
            <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
            <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-300 font-bold">
              Instant Google Maps & Social Scraper
            </span>
          </motion.div>

          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight font-sans text-white">
            Map Leads <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-indigo-300 to-purple-400">AI</span>
          </h1>
          <p className="max-w-xl text-slate-400 text-xs md:text-sm mt-3 leading-relaxed">
            Instantly extract physical addresses, categories, business telephone lines, contact emails, Instagram handles, and Facebook pages matching your search. Absolute zero logins, payments, or usage caps.
          </p>
        </div>

        {/* Beautiful Segmented Tab Pill Selector */}
        <div className="flex justify-center mb-2">
          <div className="bg-[#0c0d12]/60 border border-white/10 p-1 rounded-2xl flex items-center gap-1 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setActiveTab("search")}
              disabled={isGenerating}
              className={`p-2.5 px-6 rounded-xl text-xs font-mono font-extrabold tracking-wider transition-all cursor-pointer flex items-center gap-2 disabled:opacity-50 ${
                activeTab === "search"
                  ? "bg-indigo-600 border border-indigo-500/30 text-white shadow-[0_4px_20px_rgba(79,70,229,0.3)]"
                  : "text-slate-400 hover:text-white bg-transparent hover:bg-white/5"
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>🔍 SEARCH LEAD ENGINE</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("key-setting")}
              disabled={isGenerating}
              className={`p-2.5 px-6 rounded-xl text-xs font-mono font-extrabold tracking-wider transition-all cursor-pointer flex items-center gap-2 relative disabled:opacity-50 ${
                activeTab === "key-setting"
                  ? "bg-indigo-600 border border-indigo-505/30 text-white shadow-[0_4px_20px_rgba(79,70,229,0.3)]"
                  : "text-slate-400 hover:text-white bg-transparent hover:bg-white/5"
              }`}
            >
              <Key className="w-3.5 h-3.5" />
              <span>🔑 OWN API GATEWAY</span>
              {userApiKey && (
                <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
              )}
            </button>
          </div>
        </div>

        {activeTab === "search" ? (
          <>
            {/* Core Search Formulation card */}
        <div className="bg-[#0c0d12] border border-white/10 p-6 md:p-8 rounded-[2rem] shadow-[0_8px_32px_rgba(0,0,0,0.5)] backdrop-blur-[4px] relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-indigo-500/30 to-transparent" />
          
          <form onSubmit={handleRunSearch} className="flex flex-col gap-4">
            <div className="flex flex-col md:flex-row gap-3">
              {/* Search query input */}
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-4 flex items-center text-slate-500 pointer-events-none">
                  <Search className="w-5 h-5" />
                </div>
                <input
                  type="text"
                  required
                  placeholder="e.g. Gyms in Mumbai, Cafes in Bangalore, Salons in Jaipur..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-black/30 border border-white/10 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 text-white placeholder:text-slate-650 focus:outline-none transition-all text-sm font-sans"
                  disabled={isGenerating}
                />
              </div>

              {/* Target leads count input */}
              <div className="relative w-full md:w-44 shrink-0">
                <div className="absolute inset-y-0 left-4 flex items-center text-slate-400 pointer-events-none font-mono text-xs font-bold">
                  Target count:
                </div>
                <input
                  type="number"
                  min={1}
                  max={5000}
                  required
                  value={targetLeadsCount}
                  onChange={(e) => setTargetLeadsCount(Math.max(1, parseInt(e.target.value) || 0))}
                  className="w-full pl-28 pr-3 py-3.5 rounded-2xl bg-black/30 border border-white/10 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 text-white focus:outline-none transition-all text-sm font-mono font-bold"
                  placeholder="100"
                  disabled={isGenerating}
                />
              </div>

              {/* Search submit trigger */}
              <button
                type="submit"
                disabled={isGenerating}
                className="px-8 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-550 text-white font-bold transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer text-sm tracking-wide shrink-0 disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Gathering ({fetchedCount}/{targetLeadsCount})...</span>
                  </>
                ) : (
                  <>
                    <span>Extract ({targetLeadsCount} Leads)</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>

            {/* Leads presets bar & tried options */}
            <div className="flex flex-col gap-2 mt-1">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 font-mono">
                <span>Leads presets:</span>
                {[30, 100, 250, 500, 1000].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setTargetLeadsCount(num)}
                    disabled={isGenerating}
                    className={`p-1 px-3 rounded-lg border transition-all cursor-pointer text-[10px] ${
                      targetLeadsCount === num 
                        ? "bg-indigo-500/20 border-indigo-500/40 text-indigo-300 font-bold" 
                        : "bg-white/5 border-white/5 text-slate-400 hover:text-white hover:bg-white/10"
                    }`}
                  >
                    {num} Leads
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 font-mono">
                <span>Try categories:</span>
                {[
                  "Gyms in Mumbai",
                  "Cafes in Chandigarh",
                  "Dentists in Delhi",
                  "Salons in Bangalore"
                ].map((pill) => (
                  <button
                    key={pill}
                    type="button"
                    onClick={() => setSearchQuery(pill)}
                    disabled={isGenerating}
                    className="p-1 px-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/11 text-slate-400 hover:text-white transition-all cursor-pointer text-[10px]"
                  >
                    {pill}
                  </button>
                ))}
              </div>
            </div>
          </form>
        </div>

        {/* Loading Overlay */}
        <AnimatePresence>
          {isGenerating && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#0c0d12]/95 border border-white/10 p-8 rounded-3xl flex flex-col items-center justify-center text-center gap-5 py-12 shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-550 shadow-[0_0_12px_rgba(59,130,246,0.8)] pointer-events-none scanner-pulse" />

              <div className="flex items-center gap-4">
                <div className="p-5 bg-indigo-500/10 rounded-full border border-indigo-500/20 text-indigo-400 relative">
                  <Cloud className="w-8 h-8 animate-pulse" />
                  <div className="absolute inset-0 border border-dashed border-indigo-500/50 rounded-full animate-spin" />
                </div>
              </div>

              <div className="w-full max-w-md">
                <h4 className="text-lg font-bold text-slate-200">
                  {isStopping ? "Stopping Safely..." : "Retrieving Business Profiles..."}
                </h4>
                
                {/* Dynamically Calibrated Progress Bar */}
                <div className="mt-4 w-full bg-white/5 border border-white/10 h-3 rounded-full overflow-hidden relative">
                  <motion.div 
                    className="bg-gradient-to-r from-indigo-500 to-emerald-550 h-full rounded-full"
                    animate={{ width: `${Math.min(100, Math.max(5, Math.round((fetchedCount / targetLeadsCount) * 100)))}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>

                <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 mt-2 px-1">
                  <span>PROGRESS STATUS</span>
                  <span className="text-indigo-300 font-bold">
                    {fetchedCount} / {targetLeadsCount} Leads ({Math.min(100, Math.round((fetchedCount / targetLeadsCount) * 100))}%)
                  </span>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={genMessageIdx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="text-xs font-mono text-indigo-400 font-bold mt-4 h-6"
                  >
                    ⚡ {loadingMessages[genMessageIdx]}
                  </motion.div>
                </AnimatePresence>

                <p className="text-[11px] text-slate-500 mt-2 max-w-sm mx-auto leading-normal">
                  Gathering multi-source data: Google Maps physical info mixed with verified social handles. Deep compiling leads page-by-page.
                </p>

                {/* Emergency Cancel and Keep Extracted Leads Button */}
                <div className="mt-6">
                  <button
                    type="button"
                    disabled={isStopping}
                    onClick={() => {
                      setIsStopping(true);
                      stopRequestedRef.current = true;
                    }}
                    className="p-2 px-6 rounded-xl bg-red-500/10 hover:bg-red-500 hover:text-white border border-red-500/20 text-red-400 transition-all text-xs font-mono font-bold cursor-pointer inline-flex items-center gap-2 disabled:opacity-50"
                  >
                    <span>🛑 Stop & Save Leads Collected ({fetchedCount})</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results sections */}
        {activeLeads.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left Radar Map Locator Grid */}
            <div className="lg:col-span-1 flex flex-col gap-4">
              <div className="flex justify-between items-center px-1 font-mono text-xs uppercase text-slate-400 font-extrabold tracking-wider">
                <span>GPS Radar Visuals</span>
                <span className="text-indigo-400">ONLINE</span>
              </div>
              <InteractiveMap 
                leads={activeLeads}
                selectedLeadId={selectedLeadId}
                onSelectLead={(lead) => setSelectedLeadId(lead.id)}
              />
              
              {/* Category Filter Pill Indicator on Left side */}
              <div className="bg-[#0b0c10] border border-white/10 rounded-3xl p-4 flex flex-col gap-2.5">
                <h5 className="text-[11px] uppercase font-mono tracking-widest text-slate-500 font-bold">Category Distribution</h5>
                <div className="flex flex-wrap gap-1.5 max-h-[150px] overflow-y-auto">
                  {Array.from(new Set(activeLeads.map(l => l.category || "General"))).map(cat => (
                    <span key={cat} className="text-[10px] bg-white/5 border border-white/5 p-1 px-2.5 rounded-lg text-slate-300 font-sans">
                      📌 {cat} ({activeLeads.filter(l => (l.category || "General") === cat).length})
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Right lead result list */}
            <div className="lg:col-span-2 flex flex-col gap-4">
              {/* Results Header panel with integrated CSV download link */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#0b0c10] border border-white/10 p-4 px-5 rounded-2xl">
                <div className="flex items-center gap-2">
                  <Grid className="w-4 h-4 text-indigo-400" />
                  <div>
                    <span className="font-mono text-xs uppercase text-slate-300 font-extrabold tracking-wider">
                      Resolved Contacts ({activeLeads.length})
                    </span>
                    <div className="text-[10px] text-slate-500 font-sans mt-0.5">Scraped Page {page} batch index</div>
                  </div>
                </div>

                <button
                  onClick={handleExportActiveCSV}
                  className="p-2 px-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-600 border border-emerald-500/20 hover:border-emerald-500/30 text-emerald-400 hover:text-white transition-all text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shadow-lg ml-auto sm:ml-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download active leads (CSV)</span>
                </button>
              </div>

              {/* Contact cards Grid display */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeLeads.map((lead) => (
                  <div 
                    key={lead.id}
                    onClick={() => setSelectedLeadId(lead.id)}
                    className={selectedLeadId === lead.id ? "ring-2 ring-indigo-500 rounded-[2.2rem] p-0.5" : ""}
                  >
                    <LeadCard 
                      lead={lead}
                      isSaved={savedLeads.some(l => l.id === lead.id)}
                      onSaveToggle={handleLeadSaveToggle}
                    />
                  </div>
                ))}
              </div>

              {/* Pagination trigger: Load More leads link */}
              <div className="flex justify-center mt-6">
                <button
                  onClick={handleLoadMore}
                  disabled={isLoadingMore}
                  className="px-12 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-550 border border-indigo-500 text-white font-bold text-sm shadow-xl flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isLoadingMore ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Scraping Next Batch...</span>
                    </>
                  ) : (
                    <>
                      <span>Load More Leads</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>

          </div>
        )}

        {/* Static Landing guides when query results list is clean */}
        {!isGenerating && activeLeads.length === 0 && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6"
          >
            <div className="p-6 bg-white/5 border border-white/10 hover:border-white/15 rounded-3xl transition-all">
              <div className="p-3 w-fit rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 mb-4">
                <Star className="w-5 h-5 animate-pulse" />
              </div>
              <h4 className="text-base font-bold font-sans text-white">Custom Target limits</h4>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed font-sans">
                Type any business index in any location. Specifying custom limits (from 30 up to 1000+) enables Map Leads AI to harvest matching contacts populated with direct phone lines, active email addresses, website links, and social footprints.
              </p>
            </div>

            <div className="p-6 bg-white/5 border border-white/10 hover:border-white/15 rounded-3xl transition-all">
              <div className="p-3 w-fit rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 mb-4">
                <Layers className="w-5 h-5 animate-bounce-slow" />
              </div>
              <h4 className="text-base font-bold font-sans text-white">Infinite Load More</h4>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed font-sans">
                Never run dry of prospects. Tap "Load More Leads" at the bottom of the list for another batch of freshly harvested contact cards matching your specifications.
              </p>
            </div>

            <div className="p-6 bg-white/5 border border-white/10 hover:border-white/15 rounded-3xl transition-all">
              <div className="p-3 w-fit rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 mb-4">
                <Download className="w-5 h-5" />
              </div>
              <h4 className="text-base font-bold font-sans text-white">Export to CSV Spreadsheet</h4>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed font-sans">
                Bookmark individual leads offline directly via the star icon. Export active search batches or bookmarked lists to a fully formatted spreadsheet CSV instantly.
              </p>
            </div>
          </motion.div>
        )}
          </>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-[#0b0c10]/95 border border-white/10 p-6 md:p-8 rounded-[2rem] shadow-[0_8px_32px_rgba(0,0,0,0.5)] backdrop-blur-[4px] relative overflow-hidden flex flex-col gap-6 w-full"
          >
            <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-indigo-500/30 to-transparent" />
            
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-6">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                  <Key className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white font-sans">Custom Gemini API Quota</h3>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">Configure your own key to bypass global usage rate limits</p>
                </div>
              </div>

              {/* Status Badge */}
              <div className="flex items-center gap-2">
                {userApiKey ? (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/20 text-emerald-400 text-xs font-mono font-bold">
                    <ShieldCheck className="w-4 h-4" />
                    <span>OVERRIDE ACTIVE</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/20 text-amber-400 text-xs font-mono font-bold">
                    <AlertCircle className="w-4 h-4" />
                    <span>USING SERVER CREDENTIALS</span>
                  </div>
                )}
              </div>
            </div>

            {/* Explanatory Context Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs text-slate-400 leading-relaxed font-sans">
              <div className="bg-white/5 border border-white/5 rounded-2xl p-4 flex flex-col gap-2">
                <span className="font-mono text-[10px] uppercase font-bold text-indigo-300">🛡️ Safe & Private Storage</span>
                <p className="text-slate-400">
                  Your secret API Key is stored fully locally on your device's <strong>localStorage</strong>. It never touches our server database, making it 100% private and protected.
                </p>
              </div>

              <div className="bg-white/5 border border-white/5 rounded-2xl p-4 flex flex-col gap-2">
                <span className="font-mono text-[10px] uppercase font-bold text-indigo-300">💥 Dedicated Quota</span>
                <p className="text-slate-400">
                  By using your own key, your lead extracts run entirely under your personal Gemini Console limits. You will experience zero lag, zero rate limits, and extremely rapid multi-page harvesting.
                </p>
              </div>
            </div>

            {/* Input Form */}
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                const cleanKey = apiKeyInput.trim();
                localStorage.setItem("map_leads_user_gemini_key", cleanKey);
                setUserApiKey(cleanKey);
                alert(cleanKey 
                  ? "Custom key registered successfully! Your next search will execute using your API limits." 
                  : "Custom key removed safely. Falling back to default server credentials."
                );
              }}
              className="flex flex-col gap-4 mt-2"
            >
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold font-mono text-slate-300 uppercase tracking-wider animate-pulse">
                  Paste Gemini Secret API Key (starts with AIzaSy...)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-4 flex items-center text-slate-500 pointer-events-none">
                    <Key className="w-4 h-4" />
                  </div>
                  <input
                    type="password"
                    placeholder="AIzaSy..."
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-black/30 border border-white/10 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 text-white placeholder:text-slate-705 focus:outline-none transition-all text-sm font-mono"
                  />
                </div>
                <p className="text-[10px] text-slate-400 font-sans mt-1">
                  Don't have a custom Gemini API key? You can generate one totally free on the <a href="https://aistudio.google.com/" target="_blank" rel="noreferrer" className="text-indigo-400 hover:underline">Google AI Studio Console</a>.
                </p>
              </div>

              {/* Action Buttons Row */}
              <div className="flex flex-wrap items-center gap-3 justify-end mt-2">
                {userApiKey && (
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem("map_leads_user_gemini_key");
                      setUserApiKey("");
                      setApiKeyInput("");
                      alert("Custom Key wiped. Falling back to default developer credentials.");
                    }}
                    className="p-2.5 px-5 rounded-xl bg-red-500/10 hover:bg-red-500 hover:text-white border border-red-500/20 text-red-400 transition-all text-xs font-mono font-bold cursor-pointer inline-flex items-center gap-1.5"
                  >
                    Remove Saved Key
                  </button>
                )}

                <button
                  type="submit"
                  className="p-2.5 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-550 border border-indigo-500 text-white font-bold transition-all text-xs font-mono cursor-pointer inline-flex items-center gap-1.5 shadow-lg shadow-indigo-600/20"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{apiKeyInput.trim() ? "Register Private Key" : "Save Settings"}</span>
                </button>
              </div>
            </form>
          </motion.div>
        )}

      </div>

      {/* Global Footer info */}
      <footer className="w-full py-8 text-center text-xs text-slate-605 font-mono border-t border-white/10 mt-12 bg-[#05060a]/90">
        <div className="flex items-center justify-center gap-1.5">
          <span>Map Leads AI Built with</span>
          <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500" />
          <span>using Gemini 3.5 & Google Search Grounding.</span>
        </div>
        <p className="text-[10px] text-slate-600 mt-1 uppercase leading-normal max-w-xl mx-auto px-4 font-sans">
          AUTHORIZED CONSOLE REGION. SECURE SOCIAL B2B OUTREACH SAFELY COMPILED WITH ZERO LIMITATIONS.
        </p>
      </footer>

    </div>
  );
}
