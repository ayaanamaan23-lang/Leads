import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Menu, X, Sparkles, Trash2, Download, Bookmark, Phone, Mail, Globe, MapPin 
} from "lucide-react";
import { Lead } from "../types";

interface SidebarProps {
  savedLeads: Lead[];
  onDeleteLead: (leadId: string) => void;
  onClearAllLeads: () => void;
}

export default function Sidebar({ savedLeads, onDeleteLead, onClearAllLeads }: SidebarProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);

  // Export saved leads as custom CSV formatted sheet files
  const handleExportCSV = () => {
    if (savedLeads.length === 0) {
      alert("No leads saved yet! Scrape some and bookmark them first.");
      return;
    }

    const csvHeaders = ["Name", "Category", "Address", "Phone", "Email", "Website", "Instagram", "Facebook", "Date Scraped"];
    const csvRows = savedLeads.map((lead) => [
      `"${(lead.name || "").replace(/"/g, '""')}"`,
      `"${(lead.category || "").replace(/"/g, '""')}"`,
      `"${(lead.address || "").replace(/"/g, '""')}"`,
      `"${(lead.phone || "")}"`,
      `"${(lead.email || "")}"`,
      `"${(lead.website || "")}"`,
      `"${(lead.instagram || "")}"`,
      `"${(lead.facebook || "")}"`,
      lead.createdAt
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [csvHeaders.join(","), ...csvRows.map(r => r.join(","))].join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Saved_B2B_Leads_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      {/* Floating Menu hamburger Button on side of screen */}
      <button
        onClick={() => setIsOpen(true)}
        id="side-drawer-trigger"
        className="fixed top-4 left-4 z-40 p-2.5 rounded-xl bg-[#0b0c10]/80 border border-white/10 text-slate-300 hover:text-white shadow-[0_4px_20px_rgba(0,0,0,0.3)] hover:bg-white/10 transition-all cursor-pointer flex items-center justify-center backdrop-blur-md"
      >
        <div className="flex items-center gap-2">
          <Menu className="w-5 h-5 animate-pulse" />
          <span className="text-[11px] font-bold font-mono tracking-wider text-slate-300 hidden sm:inline">Saved Bookmarks ({savedLeads.length})</span>
        </div>
      </button>

      {/* Slide-out Sidebar Frame */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex">
            {/* Dark shadow Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />

            {/* Sidebar drawer content container */}
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="relative w-full max-w-sm h-full bg-[#05060a]/95 border-r border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.8)] flex flex-col justify-between z-10 overflow-y-auto"
            >
              {/* Inner wrapper */}
              <div className="p-6 flex flex-col gap-6">
                
                {/* Drawer Close */}
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="p-1 px-2.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-bold font-mono text-xs leading-tight uppercase tracking-wider">
                      MAP
                    </div>
                    <span className="text-sm font-bold font-sans text-white tracking-tight">Leads Bookmark Vault</span>
                  </div>
                  <button 
                    onClick={() => setIsOpen(false)}
                    className="p-1.5 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-white transition-all cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Info status block */}
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                  <div className="flex flex-col gap-2">
                    <span className="text-xs text-indigo-300 font-extrabold uppercase tracking-widest font-mono">⚡ Storage State</span>
                    <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                      All your bookmarked leads are stored fully offline on your device file storage. Scrape any business query and bookmark items to build lists that don't need logins or subscription charges.
                    </p>
                  </div>
                </div>

                {/* Saved Lead collections */}
                <div className="flex flex-col gap-3">
                  <div className="flex justify-between items-center px-1">
                    <span className="text-[10px] uppercase font-mono tracking-widest text-slate-400 font-bold flex items-center gap-1">
                      <Bookmark className="w-3.5 h-3.5 text-indigo-400" /> Bookmarked Profiles ({savedLeads.length})
                    </span>
                    {savedLeads.length > 0 && (
                      <button
                        onClick={onClearAllLeads}
                        className="text-[10px] text-red-400 hover:text-red-300 transition-colors flex items-center gap-0.5 cursor-pointer font-bold"
                        title="Clear all leads"
                      >
                        <Trash2 className="w-3 h-3" /> Clear All
                      </button>
                    )}
                  </div>

                  {savedLeads.length === 0 ? (
                    <div className="text-center py-10 border border-dashed border-white/5 rounded-2xl bg-white/[0.01]">
                      <Bookmark className="w-8 h-8 text-slate-600 mx-auto mb-2 opacity-50" />
                      <p className="text-[11px] text-slate-500 font-sans leading-relaxed px-4">
                        No bookmarked leads found. Make a scrape search and click bookmark on the business cards to add.
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2 max-h-[350px] overflow-y-auto pr-1">
                      {savedLeads.map((lead) => (
                        <div 
                          key={lead.id}
                          className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 border border-white/5 text-xs gap-2 hover:border-white/10 transition-colors group"
                        >
                          <div className="truncate flex-1 min-w-0">
                            <div className="text-slate-200 font-bold truncate group-hover:text-white">{lead.name}</div>
                            <div className="text-[9px] text-[indigo-200]/50 font-mono truncate mb-1">{lead.category || "B2B Directory"}</div>
                            <div className="flex flex-col gap-0.5 text-[9px] text-slate-400 font-sans">
                              {lead.phone && <span className="truncate flex items-center gap-1">📞 {lead.phone}</span>}
                              {lead.email && <span className="truncate flex items-center gap-1 text-indigo-300">✉️ {lead.email}</span>}
                            </div>
                          </div>
                          <button
                            onClick={() => onDeleteLead(lead.id)}
                            className="p-1.5 rounded-lg bg-red-400/15 border border-red-500/20 text-red-400 hover:bg-red-500/20 hover:text-white transition-all shrink-0 cursor-pointer"
                            title="Remove lead"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {savedLeads.length > 0 && (
                    <button
                      onClick={handleExportCSV}
                      className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-550 border border-indigo-500/20 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-lg mt-2"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export Bookmarks to CSV</span>
                    </button>
                  )}
                </div>

              </div>

              {/* Drawer footer actions */}
              <div className="p-6 border-t border-white/10 bg-[#05060a]/80 backdrop-blur-sm flex justify-between items-center text-xs">
                <span className="text-slate-500 font-mono text-[9px]">Map Leads AI team © 2026</span>
                <span className="text-[10px] bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-bold p-0.5 px-2 rounded font-sans uppercase">
                  UNLIMITED
                </span>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
