import React, { useState, useEffect, useRef } from 'react';


export default function CourseSelect({ courses, value, onChange, placeholder = 'Type course code or title...' }) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const selectedCourse = courses.find((c) => String(c.id) === String(value));

  // Keep input text synced with the currently selected course when dropdown closes
  useEffect(() => {
    if (!isOpen) {
      setQuery(selectedCourse ? `${selectedCourse.code} - ${selectedCourse.title}` : '');
    }
  }, [selectedCourse, isOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

 const filteredCourses = courses
    .filter((c) => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        `${c.code} - ${c.title}`.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      const q = query.trim().toLowerCase();
      if (!q) return a.code.localeCompare(b.code);

      const getScore = (course) => {
        const code = course.code.toLowerCase();
        const title = course.title.toLowerCase();
        if (code.startsWith(q)) return 0; // Exact prefix match on code (e.g. "EE 201")
        if (code.includes(q)) return 1;   // Partial match on code
        if (title.startsWith(q)) return 2; // Prefix match on title
        return 3;                          // Partial match on title (e.g. "Engineering")
      };

      const diff = getScore(a) - getScore(b);
      return diff !== 0 ? diff : a.code.localeCompare(b.code);
    });

  const handleSelect = (course) => {
    onChange(course.id);
    setQuery(`${course.code} - ${course.title}`);
    setIsOpen(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
    } else if (e.key === 'Enter' && isOpen && filteredCourses.length > 0) {
      e.preventDefault();
      handleSelect(filteredCourses[0]);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <input
          type="text"
          value={query}
          placeholder={placeholder}
          onFocus={() => {
            setIsOpen(true);
            setQuery(''); // Clear on focus so you can type immediately
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className="w-full p-2 pr-14 border border-gray-300 rounded-lg bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
        />

        {/* Clear button */}
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setIsOpen(true);
            }}
            className="absolute right-8 text-gray-400 hover:text-gray-600 px-1 text-xs"
            title="Clear"
          >
            ✕
          </button>
        )}

        {/* Dropdown chevron */}
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="absolute right-2 text-gray-400 hover:text-gray-600 p-1"
          tabIndex={-1}
        >
          <svg
            className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {/* Anchored Dropdown List */}
      {isOpen && (
        <ul className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto divide-y divide-gray-100">
          {filteredCourses.length === 0 ? (
            <li className="px-3 py-2.5 text-sm text-gray-400 text-center">No matching courses found</li>
          ) : (
            filteredCourses.map((c) => {
              const isSelected = String(c.id) === String(value);
              return (
                <li
                  key={c.id}
                  onMouseDown={(e) => {
                    e.preventDefault(); // Prevents input blur before selection fires
                    handleSelect(c);
                  }}
                  className={`px-3 py-2 cursor-pointer text-sm flex items-center justify-between gap-2 transition ${
                    isSelected ? 'bg-blue-50 text-blue-800 font-semibold' : 'hover:bg-gray-50 text-gray-700'
                  }`}
                >
                  <div className="truncate">
                    <span className="font-bold text-gray-900">{c.code}</span>
                    <span className="text-gray-500"> — {c.title}</span>
                  </div>
                  <span className="text-xs text-gray-400 shrink-0">{c.credits} Cr</span>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}