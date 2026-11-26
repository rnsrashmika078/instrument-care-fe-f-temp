import React from "react";

export default function SectionTabs({ tabs, active, onChange }) {
  return (
    <div className="sticky top-16 z-20 border-b border-gray-200 bg-white p-2">
      <div
        role="tablist"
        aria-label="Section tabs"
        className="no-scrollbar flex min-w-0 items-center gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1"
      >
        {tabs.map((tab) => {
          const isActive = active === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(tab.key)}
              title={tab.label}
              className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-500 focus-visible:ring-offset-2 ${
                isActive
                  ? "bg-white text-orange-600 shadow-sm"
                  : "text-gray-600 hover:bg-white/70 hover:text-gray-900"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
