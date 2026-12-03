// app/institute/register/components/Step1BasicInfo.jsx

import { useState, useRef, useEffect } from "react";

// Lucide icons (inline SVG, no extra dependency)
const GraduationCapIcon = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" />
    <path d="M22 10v6" />
    <path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" />
  </svg>
);

const BookOpenIcon = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 7v14" />
    <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
  </svg>
);

const INSTITUTION_TYPES = [
  {
    value: "COLLEGE",
    Icon: GraduationCapIcon,
    label: "College / University",
    description: "Universities, colleges, autonomous institutions and higher-education providers",
  },
  {
    value: "CENTER",
    Icon: BookOpenIcon,
    label: "Training Institute",
    description: "Coaching centres, skill-development institutes and professional training providers",
  },
];

const CENTER_CATEGORIES = [
  { value: "SCHOOL_TUITION",    label: "School Tuition" },
  { value: "STUDY_ABROAD",      label: "Study Abroad" },
  { value: "LANGUAGES",         label: "Languages" },
  { value: "IT_TECHNOLOGY",     label: "IT & Technology" },
  { value: "DESIGN_CREATIVE",   label: "Design & Creative" },
  { value: "MANAGEMENT",        label: "Management" },
  { value: "SKILL_DEVELOPMENT", label: "Skill Development" },
  { value: "EXAM_COACHING",     label: "Exam Coaching" },
];

const COLLEGE_CATEGORIES = [
  { value: "ENGINEERING",             label: "Engineering" },
  { value: "MEDICAL",                 label: "Medical" },
  { value: "NURSING",                 label: "Nursing" },
  { value: "PHARMACY",                label: "Pharmacy" },
  { value: "AYURVEDA_HOMEOPATHY",     label: "Ayurveda / Homeopathy" },
  { value: "ARTS_SCIENCE",            label: "Arts & Science" },
  { value: "MANAGEMENT",              label: "Management" },
  { value: "LAW",                     label: "Law" },
  { value: "ARCHITECTURE",            label: "Architecture" },
  { value: "COMPUTER_APPLICATIONS_IT", label: "Computer Applications / IT" },
  { value: "EDUCATION",               label: "Education" },
  { value: "DESIGN",                  label: "Design" },
  { value: "COMMERCE",                label: "Commerce" },
  { value: "HOTEL_MANAGEMENT",        label: "Hotel Management" },
  { value: "AGRICULTURE",             label: "Agriculture" },
  { value: "POLYTECHNIC",             label: "Polytechnic" },
  { value: "AVIATION",                label: "Aviation" },
  { value: "DENTAL",                  label: "Dental" },
  { value: "ALLIED_HEALTH_SCIENCES",  label: "Allied Health Sciences" },
  { value: "PARAMEDICAL",             label: "Paramedical" },
  { value: "OTHER",                   label: "Other" },
];

const COLLEGE_TYPES = [
  { value: "UNIVERSITY",         label: "University" },
  { value: "DEEMED_UNIVERSITY",  label: "Deemed-to-be University" },
  { value: "AUTONOMOUS_COLLEGE", label: "Autonomous College" },
  { value: "AFFILIATED_COLLEGE", label: "Affiliated College" },
  { value: "CONSTITUENT_COLLEGE", label: "Constituent College" },
  { value: "INSTITUTE",          label: "Institute" },
  { value: "OTHER",              label: "Other" },
];

const OWNERSHIP_TYPES = [
  { value: "GOVERNMENT", label: "Government" },
  { value: "PRIVATE",    label: "Private" },
  { value: "PUBLIC",     label: "Public" },
  { value: "OTHER",      label: "Other" },
];

// Secondary category rules — CENTER only (Colleges allow any other category, multi-select).
// SCHOOL_TUITION → Languages, Exam Coaching only
// STUDY_ABROAD   → Languages only
// All others     → any category except SCHOOL_TUITION, STUDY_ABROAD, and themselves
const ALLOWED_SECONDARY = {
  SCHOOL_TUITION:    ["LANGUAGES", "EXAM_COACHING"],
  STUDY_ABROAD:      ["LANGUAGES"],
  LANGUAGES:         ["IT_TECHNOLOGY", "DESIGN_CREATIVE", "MANAGEMENT", "SKILL_DEVELOPMENT", "EXAM_COACHING"],
  IT_TECHNOLOGY:     ["LANGUAGES", "DESIGN_CREATIVE", "MANAGEMENT", "SKILL_DEVELOPMENT", "EXAM_COACHING"],
  DESIGN_CREATIVE:   ["LANGUAGES", "IT_TECHNOLOGY", "MANAGEMENT", "SKILL_DEVELOPMENT", "EXAM_COACHING"],
  MANAGEMENT:        ["LANGUAGES", "IT_TECHNOLOGY", "DESIGN_CREATIVE", "SKILL_DEVELOPMENT", "EXAM_COACHING"],
  SKILL_DEVELOPMENT: ["LANGUAGES", "IT_TECHNOLOGY", "DESIGN_CREATIVE", "MANAGEMENT", "EXAM_COACHING"],
  EXAM_COACHING:     ["LANGUAGES", "IT_TECHNOLOGY", "DESIGN_CREATIVE", "MANAGEMENT", "SKILL_DEVELOPMENT"],
};

const inputClass = "w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500";
const labelClass = "block text-sm font-medium text-gray-700 mb-2";

// Searchable dropdown (no extra dependency)
function SearchSelect({ name, value, options, onChange, placeholder = "Search or select a category" }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("touchstart", handler);
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("touchstart", handler);
    };
  }, []);

  useEffect(() => {
    if (open) searchRef.current?.focus();
    else setQuery("");
  }, [open]);

  const selected = options.find(o => o.value === value);
  const filtered = options.filter(o => o.label.toLowerCase().includes(query.trim().toLowerCase()));

  const pick = (val) => {
    onChange({ target: { name, value: val } });
    setOpen(false);
  };

  return (
    <div ref={wrapRef} className="relative">
      <button type="button" onClick={() => setOpen(o => !o)}
        className={`${inputClass} bg-white text-left flex items-center justify-between gap-2`}>
        <span className={selected ? "text-gray-900" : "text-gray-400"}>
          {selected ? selected.label : placeholder}
        </span>
        <svg className={`w-4 h-4 shrink-0 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`}
          xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
          <div className="flex items-center gap-2 px-3 py-2 border-b border-gray-100">
            <svg className="w-4 h-4 shrink-0 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
              fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input ref={searchRef} type="text" value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Escape") setOpen(false);
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (filtered.length > 0) pick(filtered[0].value);
                }
              }}
              placeholder="Type to search..."
              className="w-full text-sm text-gray-900 placeholder-gray-400 focus:outline-none" />
          </div>
          <ul className="max-h-56 overflow-y-auto py-1" role="listbox">
            {filtered.length === 0 ? (
              <li className="px-4 py-2.5 text-sm text-gray-400">No matches</li>
            ) : (
              filtered.map(o => (
                <li key={o.value} role="option" aria-selected={o.value === value}>
                  <button type="button" onClick={() => pick(o.value)}
                    className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between gap-2 hover:bg-gray-50 ${
                      o.value === value ? "text-blue-700 bg-blue-50 font-medium" : "text-gray-700"
                    }`}>
                    <span>{o.label}</span>
                    {o.value === value && (
                      <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function Step1BasicInfo({ formData, onChange, onSecondaryToggle, onNext }) {
  const isCollege = formData.institutionType === "COLLEGE";
  const isStudyAbroad = !isCollege && formData.primaryCategory === "STUDY_ABROAD";

  const CATEGORIES = isCollege ? COLLEGE_CATEGORIES : CENTER_CATEGORIES;

  const availableSecondary = !formData.primaryCategory
    ? []
    : isCollege
    ? COLLEGE_CATEGORIES.filter(cat => cat.value !== formData.primaryCategory && cat.value !== "OTHER")
    : CATEGORIES.filter(cat => ALLOWED_SECONDARY[formData.primaryCategory]?.includes(cat.value));

  const validate = () => {
    if (!formData.institutionType) return "Please select what you'd like to list";
    if (!formData.instituteName) return `${isCollege ? "College" : "Institute"} name is required`;
    if (!formData.primaryCategory) return "Please select a primary category";
    if (formData.primaryCategory === "OTHER" && !(formData.primaryCategoryOther || "").trim()) {
      return "Please enter your category";
    }
    if (isCollege) {
      if (!formData.collegeType) return "Please select the institution type (University/College/Institute)";
      if (!formData.ownership) return "Please select the ownership type";
    } else if (!isStudyAbroad && !formData.teachingMode) {
      return "Please select a teaching mode";
    }
    return null;
  };

  const handleNext = () => {
    const error = validate();
    if (error) { onNext(error); return; }
    onNext(null);
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <h2 className="text-xl font-bold text-gray-900">Basic Information</h2>
        <p className="text-gray-500 text-sm mt-1">Tell us about what you're listing</p>
      </div>

      {/* Institution Type */}
      <div>
        <label className={labelClass}>What would you like to list? *</label>
        <div className="grid grid-cols-1 gap-3">
          {INSTITUTION_TYPES.map(type => {
            const selected = formData.institutionType === type.value;
            return (
              <button key={type.value} type="button"
                onClick={() => onChange({ target: { name: "institutionType", value: type.value } })}
                className={`p-4 border-2 rounded-xl transition-all text-left flex items-start gap-3 ${
                  selected
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-200 bg-white hover:border-gray-400"
                }`}>
                <span className={`shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${
                  selected ? "bg-blue-100 text-blue-600" : "bg-gray-100 text-gray-600"
                }`}>
                  <type.Icon className="w-5 h-5" />
                </span>
                <span className="flex-1">
                  <span className={`block text-sm font-semibold ${selected ? "text-blue-700" : "text-gray-900"}`}>
                    {type.label}
                  </span>
                  <span className="block text-xs text-gray-500 mt-1 leading-snug">
                    {type.description}
                  </span>
                </span>
                {selected && (
                  <svg className="w-5 h-5 shrink-0 text-blue-600 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {formData.institutionType && (
        <>
          {/* Name */}
          <div>
            <label className={labelClass}>{isCollege ? "College / University Name" : "Institute Name"} *</label>
            <input type="text" name="instituteName" value={formData.instituteName}
              onChange={onChange}
              placeholder={isCollege ? "e.g. St. Xavier's College" : "e.g. Brilliant Academy"}
              className={inputClass} />
          </div>

          {/* College Type + Ownership — College only */}
          {isCollege && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Institution Type *</label>
                <select name="collegeType" value={formData.collegeType || ""}
                  onChange={onChange} className={`${inputClass} bg-white`}>
                  <option value="">Select type</option>
                  {COLLEGE_TYPES.map(t => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Ownership *</label>
                <select name="ownership" value={formData.ownership || ""}
                  onChange={onChange} className={`${inputClass} bg-white`}>
                  <option value="">Select ownership</option>
                  {OWNERSHIP_TYPES.map(o => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
                <p className="text-xs text-gray-400 mt-1">Who owns or controls the institution</p>
              </div>
            </div>
          )}

          {/* Primary Category */}
          <div>
            <label className={labelClass}>
              Primary Category * <span className="text-gray-400 font-normal ml-1">(Main focus area)</span>
            </label>
            <SearchSelect name="primaryCategory" value={formData.primaryCategory}
              options={CATEGORIES} onChange={onChange} />
          </div>

          {/* Other category — free text */}
          {formData.primaryCategory === "OTHER" && (
            <div>
              <label className={labelClass}>Other *</label>
              <input type="text" name="primaryCategoryOther" value={formData.primaryCategoryOther || ""}
                onChange={onChange} placeholder="Enter your category"
                className={inputClass} />
            </div>
          )}

          {/* Secondary Categories */}
          {formData.primaryCategory && availableSecondary.length > 0 && (
            <div>
              <label className={labelClass}>
                Secondary Categories <span className="text-gray-400 font-normal ml-1">(Optional)</span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {availableSecondary.map(cat => {
                  const selected = formData.secondaryCategories.includes(cat.value);
                  return (
                    <button key={cat.value} type="button"
                      onClick={() => onSecondaryToggle(cat.value)}
                      className={`px-3 py-2.5 border-2 rounded-lg text-sm font-medium transition-all text-left flex items-center justify-between gap-2 ${
                        selected
                          ? "border-blue-500 bg-blue-50 text-blue-700"
                          : "border-gray-200 bg-white text-gray-700 hover:border-gray-400"
                      }`}>
                      <span>{cat.label}</span>
                      {selected && (
                        <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Study Abroad notice — Center only */}
          {isStudyAbroad && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700">
              As a study abroad consultancy, you can add countries and services from your dashboard after registration.
            </div>
          )}

          {/* Teaching Mode — Center only, hidden for Study Abroad and Colleges */}
          {!isCollege && !isStudyAbroad && (
            <div>
              <label className={labelClass}>
                Teaching Mode * <span className="text-gray-400 font-normal ml-1">(How do you teach?)</span>
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { value: "ONLINE",  label: "Online",  icon: "M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" },
                  { value: "OFFLINE", label: "Offline", icon: "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" },
                  { value: "HYBRID",  label: "Hybrid",  icon: "M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" },
                ].map(mode => (
                  <button key={mode.value} type="button"
                    onClick={() => onChange({ target: { name: "teachingMode", value: mode.value } })}
                    className={`py-3 px-2 border-2 rounded-lg text-sm font-medium transition-all ${
                      formData.teachingMode === mode.value
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-gray-200 bg-white text-gray-700 hover:border-gray-400"
                    }`}>
                    <div className="flex flex-col items-center gap-1.5">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={mode.icon} />
                      </svg>
                      {mode.label}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <button type="button" onClick={handleNext}
            className="w-full py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors">
            Next →
          </button>
        </>
      )}
    </div>
  );
}