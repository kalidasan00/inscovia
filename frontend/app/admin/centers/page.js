// app/admin/centers/page.js
"use client";
import { useState, useEffect, useRef } from "react";
import { Building2, Search, Trash2, Eye, X, Star, ImagePlus, Upload, Loader2 } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001/api";

const MAX_FILE_MB = 5;
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"];

function ConfirmModal({ message, onConfirm, onCancel, confirmLabel = "Delete" }) {
  return (
    <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6">
        <p className="text-gray-800 font-medium mb-6">{message}</p>
        <div className="flex gap-3 justify-end">
          <button onClick={onCancel} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200">
            Cancel
          </button>
          <button onClick={onConfirm} className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700">
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// Hidden file input + button that opens it
function FilePickButton({ onPick, disabled, busy, children, className }) {
  const inputRef = useRef(null);
  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED_TYPES.join(",")}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // allow picking the same file again
          if (file) onPick(file);
        }}
      />
      <button
        type="button"
        disabled={disabled || busy}
        onClick={() => inputRef.current?.click()}
        className={className}
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
        {busy ? "Uploading..." : children}
      </button>
    </>
  );
}

function PhotosModal({ center, onClose, onChanged }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null); // "logo" | "cover" | "gallery" | imageUrl being removed
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [removeUrl, setRemoveUrl] = useState(null);

  const token = () => localStorage.getItem("adminToken");

  useEffect(() => {
    loadPhotos();
    const onKey = (e) => { if (e.key === "Escape" && !removeUrl) onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadPhotos() {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/admin/centers/${center.id}/photos`, {
        headers: { Authorization: `Bearer ${token()}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not load photos");
      setData(json.center);
    } catch (e) {
      setError(e.message || "Could not load photos");
    } finally {
      setLoading(false);
    }
  }

  function checkFile(file) {
    if (!ALLOWED_TYPES.includes(file.type)) return "Use a JPG, PNG, GIF or WebP image.";
    if (file.size > MAX_FILE_MB * 1024 * 1024) return `Image is larger than ${MAX_FILE_MB}MB. Choose a smaller file.`;
    return null;
  }

  async function upload(kind, file) {
    const problem = checkFile(file);
    if (problem) { setError(problem); return; }

    setError(null);
    setNotice(null);
    setBusy(kind);

    try {
      const form = new FormData();
      form.append(kind === "logo" ? "logo" : "image", file);

      const res = await fetch(`${API_URL}/admin/centers/${center.id}/photos/${kind}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token()}` },
        body: form,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || json.message || "Upload failed");

      setData((prev) => {
        if (kind === "logo") return { ...prev, logo: json.logoUrl };
        if (kind === "cover") return { ...prev, image: json.imageUrl };
        return { ...prev, gallery: json.gallery };
      });
      setNotice(kind === "logo" ? "Logo updated." : kind === "cover" ? "Cover updated." : "Photo added to gallery.");
      onChanged();
    } catch (e) {
      setError(e.message || "Upload failed");
    } finally {
      setBusy(null);
    }
  }

  async function removeGalleryPhoto(url) {
    setRemoveUrl(null);
    setError(null);
    setNotice(null);
    setBusy(url);

    try {
      const res = await fetch(`${API_URL}/admin/centers/${center.id}/photos/gallery`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: url }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || json.message || "Could not remove photo");

      setData((prev) => ({ ...prev, gallery: json.gallery }));
      setNotice("Photo removed from gallery.");
      onChanged();
    } catch (e) {
      setError(e.message || "Could not remove photo");
    } finally {
      setBusy(null);
    }
  }

  const gallery = data?.gallery || [];
  const limit = data?.galleryLimit || 3;
  const anyBusy = busy !== null;

  const btn = "inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed";

  return (
    <div
      className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => { if (e.target === e.currentTarget && !anyBusy) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="photos-title"
        className="bg-white w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-xl shadow-xl"
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b px-5 py-4 flex items-start justify-between gap-3 z-10">
          <div className="min-w-0">
            <h3 id="photos-title" className="font-semibold text-gray-900">Photos</h3>
            <p className="text-sm text-gray-500 truncate">{center.name}</p>
          </div>
          <button
            onClick={onClose}
            disabled={anyBusy}
            aria-label="Close"
            className="p-2 -m-1 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          {/* Messages */}
          <div aria-live="polite">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start justify-between gap-3 text-red-700 text-sm">
                {error}
                <button onClick={() => setError(null)} aria-label="Dismiss"><X className="w-4 h-4" /></button>
              </div>
            )}
            {notice && !error && (
              <div className="p-3 bg-green-50 border border-green-200 rounded-lg flex items-start justify-between gap-3 text-green-700 text-sm">
                {notice}
                <button onClick={() => setNotice(null)} aria-label="Dismiss"><X className="w-4 h-4" /></button>
              </div>
            )}
          </div>

          {loading ? (
            <div className="py-12 text-center">
              <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent mx-auto" />
            </div>
          ) : !data ? null : (
            <>
              {/* Logo */}
              <section>
                <h4 className="text-sm font-semibold text-gray-900 mb-2">Logo</h4>
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 shrink-0 rounded-xl border bg-gray-50 flex items-center justify-center overflow-hidden">
                    {data.logo ? (
                      <img src={data.logo} alt={`${center.name} logo`} className="w-full h-full object-contain" />
                    ) : (
                      <Building2 className="w-8 h-8 text-gray-300" />
                    )}
                  </div>
                  <div>
                    <FilePickButton
                      onPick={(f) => upload("logo", f)}
                      disabled={anyBusy}
                      busy={busy === "logo"}
                      className={`${btn} bg-primary text-white hover:bg-primary/90`}
                    >
                      {data.logo ? "Replace logo" : "Upload logo"}
                    </FilePickButton>
                    <p className="text-xs text-gray-500 mt-1.5">Square image works best.</p>
                  </div>
                </div>
              </section>

              {/* Cover */}
              <section>
                <h4 className="text-sm font-semibold text-gray-900 mb-2">Cover image</h4>
                <div className="aspect-[16/9] w-full rounded-xl border bg-gray-50 overflow-hidden flex items-center justify-center mb-3">
                  {data.image ? (
                    <img src={data.image} alt={`${center.name} cover`} className="w-full h-full object-cover" />
                  ) : (
                    <p className="text-sm text-gray-400">No cover image yet</p>
                  )}
                </div>
                <FilePickButton
                  onPick={(f) => upload("cover", f)}
                  disabled={anyBusy}
                  busy={busy === "cover"}
                  className={`${btn} bg-primary text-white hover:bg-primary/90`}
                >
                  {data.image ? "Replace cover" : "Upload cover"}
                </FilePickButton>
              </section>

              {/* Gallery */}
              <section>
                <div className="flex items-baseline justify-between mb-2">
                  <h4 className="text-sm font-semibold text-gray-900">Gallery</h4>
                  <span className="text-xs text-gray-500">{gallery.length} of {limit} photos</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {gallery.map((url, i) => (
                    <div key={url} className="relative aspect-[4/3] rounded-xl overflow-hidden border bg-gray-50">
                      <img src={url} alt={`Gallery photo ${i + 1}`} className="w-full h-full object-cover" />
                      {busy === url ? (
                        <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
                          <Loader2 className="w-6 h-6 animate-spin text-gray-600" />
                        </div>
                      ) : (
                        <button
                          onClick={() => setRemoveUrl(url)}
                          disabled={anyBusy}
                          aria-label={`Remove gallery photo ${i + 1}`}
                          className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-1 bg-white/95 text-red-600 text-xs font-medium rounded-md shadow hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                      )}
                    </div>
                  ))}

                  {gallery.length < limit && (
                    <GalleryAddTile
                      onPick={(f) => upload("gallery", f)}
                      disabled={anyBusy}
                      busy={busy === "gallery"}
                    />
                  )}
                </div>

                {gallery.length >= limit && (
                  <p className="text-xs text-gray-500 mt-2">Gallery is full. Remove a photo to add another.</p>
                )}
              </section>

              <p className="text-xs text-gray-500">JPG, PNG, GIF or WebP, up to {MAX_FILE_MB}MB each.</p>
            </>
          )}
        </div>
      </div>

      {removeUrl && (
        <ConfirmModal
          message="Remove this photo from the gallery? It will also be deleted from storage."
          confirmLabel="Remove"
          onConfirm={() => removeGalleryPhoto(removeUrl)}
          onCancel={() => setRemoveUrl(null)}
        />
      )}
    </div>
  );
}

function GalleryAddTile({ onPick, disabled, busy }) {
  const inputRef = useRef(null);
  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED_TYPES.join(",")}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onPick(file);
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={disabled || busy}
        className="aspect-[4/3] rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center gap-1 text-gray-500 hover:bg-gray-50 hover:border-gray-400 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {busy ? (
          <>
            <Loader2 className="w-6 h-6 animate-spin" />
            <span className="text-xs">Uploading...</span>
          </>
        ) : (
          <>
            <ImagePlus className="w-6 h-6" />
            <span className="text-xs font-medium">Add photo</span>
          </>
        )}
      </button>
    </>
  );
}

export default function AdminCenters() {
  const [centers, setCenters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [photosCenter, setPhotosCenter] = useState(null);

  useEffect(() => { fetchCenters(); }, []);

  const fetchCenters = async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_URL}/admin/centers`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setCenters(data.centers || []);
    } catch {
      setError("Failed to load centers");
    } finally {
      if (!quiet) setLoading(false);
    }
  };

  const handleDelete = (center) => {
    setConfirm({
      message: `Delete "${center.name}"? This cannot be undone.`,
      onConfirm: async () => {
        setConfirm(null);
        try {
          const token = localStorage.getItem("adminToken");
          const res = await fetch(`${API_URL}/admin/centers/${center.id}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` }
          });
          if (!res.ok) throw new Error();
          setSuccess("Center deleted.");
          fetchCenters();
        } catch {
          setError("Failed to delete center");
        }
      }
    });
  };

  const filtered = centers.filter(c => {
    const q = searchQuery.toLowerCase();
    return (
      c.name?.toLowerCase().includes(q) ||
      c.type?.toLowerCase().includes(q) ||
      c.city?.toLowerCase().includes(q) ||
      c.state?.toLowerCase().includes(q) ||
      c.owner?.instituteName?.toLowerCase().includes(q)
    );
  });

  return (
    <>
      {confirm && (
        <ConfirmModal
          message={confirm.message}
          onConfirm={confirm.onConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}

      {photosCenter && (
        <PhotosModal
          center={photosCenter}
          onClose={() => setPhotosCenter(null)}
          onChanged={() => fetchCenters(true)}
        />
      )}

      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Centers</h2>
        <p className="text-sm text-gray-500 mt-1">
          Showing {filtered.length} of {centers.length} centers
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between text-red-700 text-sm">
          {error}
          <button onClick={() => setError(null)}><X className="w-4 h-4" /></button>
        </div>
      )}
      {success && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center justify-between text-green-700 text-sm">
          {success}
          <button onClick={() => setSuccess(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Search */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 mb-4">
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, type, city, or owner..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent mx-auto" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-xl border border-gray-200">
          <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No centers found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map(center => (
            <div key={center.id} className="bg-white rounded-xl border border-gray-200 p-5">
              {center.image ? (
                <img src={center.image} alt={center.name}
                  className="w-full h-40 object-cover rounded-lg mb-4" />
              ) : (
                <button
                  onClick={() => setPhotosCenter(center)}
                  className="w-full h-40 rounded-lg mb-4 border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-1 text-gray-400 hover:bg-gray-50 hover:text-gray-600"
                >
                  <ImagePlus className="w-6 h-6" />
                  <span className="text-sm">No cover image. Add photos</span>
                </button>
              )}

              <div className="flex items-start justify-between gap-2 mb-3">
                <h3 className="font-semibold text-gray-900">{center.name}</h3>
                <span className="px-2 py-0.5 text-xs font-medium bg-blue-50 text-blue-700 rounded-full shrink-0">
                  {center.type}
                </span>
              </div>

              <div className="space-y-1 text-sm text-gray-600 mb-3">
                <p>{center.city}, {center.state}</p>
                {center.rating > 0 && (
                  <p className="flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
                    {center.rating.toFixed(1)}
                  </p>
                )}
                {center.courses?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {center.courses.slice(0, 3).map((c, i) => (
                      <span key={i} className="text-xs bg-gray-100 px-2 py-0.5 rounded">{c}</span>
                    ))}
                    {center.courses.length > 3 && (
                      <span className="text-xs bg-gray-100 px-2 py-0.5 rounded">+{center.courses.length - 3}</span>
                    )}
                  </div>
                )}
              </div>

              {center.owner && (
                <div className="border-t pt-3 mb-3 text-sm text-gray-600">
                  <p><span className="font-medium">Owner:</span> {center.owner.instituteName}</p>
                  <p className="text-xs text-gray-500">{center.owner.email}</p>
                  <div className="flex gap-1.5 mt-1.5">
                    {center.owner.isVerified && (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Verified</span>
                    )}
                    <span className={`text-xs px-2 py-0.5 rounded-full ${center.owner.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                      {center.owner.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex gap-2 border-t pt-3">
                <a
                  href={`/centers/${center.slug || center.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-primary text-white text-sm rounded-lg hover:bg-primary/90"
                >
                  <Eye className="w-4 h-4" /> View
                </a>
                <button
                  onClick={() => setPhotosCenter(center)}
                  className="flex items-center gap-1.5 px-3 py-2 bg-gray-100 text-gray-700 text-sm rounded-lg hover:bg-gray-200"
                >
                  <ImagePlus className="w-4 h-4" /> Photos
                </button>
                <button
                  onClick={() => handleDelete(center)}
                  className="flex items-center gap-1.5 px-3 py-2 bg-red-50 text-red-600 text-sm rounded-lg hover:bg-red-100"
                >
                  <Trash2 className="w-4 h-4" /> Delete
                </button>
              </div>

              <p className="text-xs text-gray-400 mt-3">
                Created {new Date(center.createdAt).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </>
  );
}