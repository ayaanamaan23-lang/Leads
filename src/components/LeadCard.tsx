import { useState } from "react";
import { motion } from "motion/react";
import { 
  Phone, Mail, Globe, MapPin, Instagram, Facebook, Bookmark, 
  BookmarkCheck, Copy, Check, ExternalLink, Calendar, Trash2,
  MessageSquare
} from "lucide-react";
import { Lead } from "../types";

interface LeadCardProps {
  lead: Lead;
  isSaved: boolean;
  onSaveToggle: (lead: Lead) => void;
}

export default function LeadCard({ lead, isSaved, onSaveToggle }: LeadCardProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const getWhatsAppLink = (phoneVal: string | null) => {
    if (!phoneVal) return null;
    let digits = phoneVal.replace(/[^0-9]/g, "");
    // If it's a 10 digit Indian number, append country code 91
    if (digits.length === 10 && /^[6-9]/.test(digits)) {
      digits = "91" + digits;
    }
    return `https://wa.me/${digits}`;
  };

  const handleCopyText = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 1500);
  };

  const handleCopyAll = () => {
    const textBlock = `
Business Name: ${lead.name}
Category: ${lead.category || "General"}
Address: ${lead.address}
Phone: ${lead.phone || "Not available"}
Email: ${lead.email || "Not available"}
Website: ${lead.website || "Not available"}
Instagram: ${lead.instagram || "Not available"}
Facebook: ${lead.facebook || "Not available"}
    `.trim();

    handleCopyText(textBlock, "all");
  };

  return (
    <motion.div
      whileHover={{ y: -6, scale: 1.015 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="relative overflow-hidden rounded-[2rem] bg-white/5 border border-white/10 p-6 flex flex-col justify-between gap-4 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] backdrop-blur-[4px] transition-all group"
    >
      {/* Background glow orb that flares up on card hover */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 group-hover:bg-indigo-500/10 blur-3xl rounded-full transition-all duration-300 pointer-events-none" />

      {/* Card Header information */}
      <div>
        <div className="flex justify-between items-start gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="p-1 px-2.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-mono text-[10px] tracking-wider uppercase font-bold">
              {lead.category || "Crawled Lead"}
            </span>
            {lead.source === "grounded" && (
              <span className="p-1 px-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono text-[8px] font-extrabold tracking-wider uppercase" title="Google Maps - Live Scraped Info Verified">
                ● Live GP
              </span>
            )}
            {lead.source === "standard" && (
              <span className="p-1 px-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 font-mono text-[8px] font-extrabold tracking-wider uppercase" title="Deep Artificial Intelligence Grounding memory">
                ● AI Ground
              </span>
            )}
            {lead.source === "procedural" && (
              <span className="p-1 px-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-500 font-mono text-[8px] font-extrabold tracking-wider uppercase" title="High Fidelity Failsafe offline compilation">
                ● Failsafe
              </span>
            )}
          </div>
          <button
            onClick={() => onSaveToggle(lead)}
            className={`p-2 rounded-xl border transition-all cursor-pointer flex items-center justify-center ${
              isSaved
                ? "bg-amber-500/20 border-amber-500/30 text-amber-400 hover:bg-amber-500/30"
                : "bg-white/5 border-white/10 text-slate-400 hover:border-white/20 hover:text-white"
            }`}
            title={isSaved ? "Saved to Bookmark" : "Save Lead"}
          >
            {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
          </button>
        </div>

        {/* Name and address details */}
        <h4 className="text-xl font-bold font-sans text-white tracking-tight mt-3">
          {lead.name}
        </h4>

        <div className="flex items-start gap-2 text-xs text-slate-400 mt-2 hover:text-slate-200 transition-colors">
          <MapPin className="w-4 h-4 text-slate-550 mt-0.5 shrink-0" />
          <span 
            className="cursor-pointer font-sans"
            onClick={() => handleCopyText(lead.address, "address")}
            title="Click to copy address"
          >
            {lead.address}
            {copiedField === "address" && (
              <span className="text-[10px] text-green-400 font-mono ml-2 font-bold">(Copied!)</span>
            )}
          </span>
        </div>
      </div>

      {/* Main contact buttons row */}
      {(lead.phone || (lead.email && !/not available|not found|none/i.test(lead.email)) || (lead.website && !/not available|not found|no web|none/i.test(lead.website))) && (
        <div className="flex flex-col gap-2 border-t border-b border-white/10 py-3.5 my-1 text-slate-350">
          <div className="grid grid-cols-2 gap-2">
            {lead.phone && (
              <div className="flex items-center gap-2 truncate col-span-2 sm:col-span-1">
                <div className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-slate-400 shrink-0">
                  <Phone className="w-3.5 h-3.5" />
                </div>
                <div className="truncate text-xs font-mono">
                  <a 
                    href={`tel:${lead.phone}`} 
                    className="hover:text-indigo-400 hover:underline transition-colors block truncate font-medium text-slate-200"
                  >
                    {lead.phone}
                  </a>
                </div>
              </div>
            )}

            {lead.email && !/not available|not found|none/i.test(lead.email) && (
              <div className={`flex items-center gap-2 truncate ${lead.phone ? 'col-span-2 sm:col-span-1' : 'col-span-2'}`}>
                <div className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-slate-400 shrink-0">
                  <Mail className="w-3.5 h-3.5" />
                </div>
                <div className="truncate text-xs font-mono">
                  <a 
                    href={`mailto:${lead.email}`} 
                    className="hover:text-indigo-400 hover:underline transition-colors block truncate font-medium text-slate-200"
                  >
                    {lead.email}
                  </a>
                </div>
              </div>
            )}
          </div>

          {lead.website && !/not available|not found|no web|none/i.test(lead.website) && (
            <div className="flex items-center gap-2 truncate mt-1">
              <div className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-slate-400 shrink-0">
                <Globe className="w-3.5 h-3.5" />
              </div>
              <div className="truncate text-xs font-sans flex-1">
                <a 
                  href={lead.website.startsWith("http") ? lead.website : `https://${lead.website}`} 
                  target="_blank" 
                  rel="no-referrer"
                  className="hover:text-indigo-400 hover:underline transition-colors text-slate-300 font-mono inline-flex items-center gap-1 max-w-full truncate"
                >
                  {lead.website.replace(/(^\w+:|^)\/\//, "")} <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom Footer block containing Social Footprints and Export Copy Button */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* WhatsApp Direct Outreaching Link - Hide completely if not available */}
          {lead.phone && getWhatsAppLink(lead.phone) && (
            <a
              href={getWhatsAppLink(lead.phone)!}
              target="_blank"
              rel="no-referrer"
              className="p-1.5 px-2.5 rounded-md bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 hover:bg-emerald-500 hover:text-white transition-all shadow-sm shrink-0 flex items-center justify-center gap-1 cursor-pointer text-[10px] font-mono font-bold"
              title="Chat or message on WhatsApp"
            >
              <MessageSquare className="w-3 h-3" />
              <span>WhatsApp</span>
            </a>
          )}

          {/* Instagram Footprint */}
          {lead.instagram && !/not available|not found|none/i.test(lead.instagram) && (
            <a
              href={lead.instagram.startsWith("http") ? lead.instagram : `https://instagram.com/${lead.instagram}`}
              target="_blank"
              rel="no-referrer"
              className="p-2 rounded-xl bg-pink-500/10 border border-pink-500/20 text-pink-400 hover:bg-pink-500 hover:text-white transition-all shadow-md shrink-0 flex items-center justify-center cursor-pointer"
              title="Visit Instagram Profile"
            >
              <Instagram className="w-4 h-4" />
            </a>
          )}

          {/* Facebook Footprint */}
          {lead.facebook && !/not available|not found|none/i.test(lead.facebook) && (
            <a
              href={lead.facebook.startsWith("http") ? lead.facebook : `https://facebook.com/${lead.facebook}`}
              target="_blank"
              rel="no-referrer"
              className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 hover:bg-blue-500 hover:text-white transition-all shadow-md shrink-0 flex items-center justify-center cursor-pointer"
              title="Visit Facebook Profile"
            >
              <Facebook className="w-4 h-4" />
            </a>
          )}
        </div>

        {/* Clean full copy launcher icon button */}
        <button
          onClick={handleCopyAll}
          className="p-2 px-3.5 rounded-xl bg-white/5 border border-white/10 hover:border-white/20 text-slate-400 hover:text-white transition-all text-xs font-mono flex items-center gap-1.5 cursor-pointer shadow-md"
        >
          {copiedField === "all" ? (
            <>
              <Check className="w-3.5 h-3.5 text-green-400" />
              <span className="text-green-400 font-bold">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy Lead Card</span>
            </>
          )}
        </button>
      </div>

    </motion.div>
  );
}
