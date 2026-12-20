// backend/src/controllers/admin-center-photos.controller.js
// Admin-only photo management for centers (logo, cover, gallery).
// Same upload settings as the institute side, but no ownership check:
// access is controlled by adminOnly + centers:write in the routes file.
import prisma from "../lib/prisma.js";
import cloudinary from "../config/cloudinary.js";
import { getTransformations } from "../utils/cloudinaryUpload.js";

const GALLERY_LIMIT = 3; // same as institutes

// Extract Cloudinary public ID from a secure URL
const getPublicIdFromUrl = (url) => {
  try {
    const parts = url.split("/");
    const uploadIndex = parts.indexOf("upload");
    if (uploadIndex === -1) return null;
    const afterUpload = parts.slice(uploadIndex + 1);
    const startIndex = /^v\d+$/.test(afterUpload[0]) ? 1 : 0;
    return afterUpload.slice(startIndex).join("/").replace(/\.[^/.]+$/, "");
  } catch {
    return null;
  }
};

// Upload a buffer to Cloudinary with a 30s timeout
const uploadToCloudinary = (buffer, folder, transformation) =>
  new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Upload timeout after 30 seconds")), 30000);
    const stream = cloudinary.uploader.upload_stream(
      { folder, transformation, resource_type: "image" },
      (error, result) => {
        clearTimeout(timeout);
        if (error) reject(error);
        else resolve(result);
      }
    );
    stream.end(buffer);
  });

const sendUploadError = (res, error, fallback) => {
  if (error.message?.includes("timeout")) {
    return res.status(408).json({ error: "Upload timeout — please try again" });
  }
  return res.status(500).json({ error: fallback });
};

const findCenter = (id) =>
  prisma.center.findUnique({
    where: { id: String(id) },
    select: { id: true, name: true, slug: true, logo: true, image: true, gallery: true },
  });

// GET /api/admin/centers/:id/photos
export const adminGetCenterPhotos = async (req, res) => {
  try {
    const center = await findCenter(req.params.id);
    if (!center) return res.status(404).json({ error: "Center not found" });
    res.json({
      success: true,
      center: { ...center, gallery: center.gallery || [], galleryLimit: GALLERY_LIMIT },
    });
  } catch (error) {
    console.error("❌ Admin get center photos error:", error);
    res.status(500).json({ error: "Failed to load center photos" });
  }
};

// POST /api/admin/centers/:id/photos/logo   (field: "logo")
export const adminUploadLogo = async (req, res) => {
  try {
    if (!req.file?.buffer) return res.status(400).json({ error: "No file uploaded" });

    const center = await findCenter(req.params.id);
    if (!center) return res.status(404).json({ error: "Center not found" });

    const config = getTransformations("logo");
    const result = await uploadToCloudinary(req.file.buffer, "logos", config.transformation);

    await prisma.center.update({ where: { id: center.id }, data: { logo: result.secure_url } });

    console.log(`✅ Admin uploaded logo for ${center.name}`);
    res.json({ success: true, logoUrl: result.secure_url });
  } catch (error) {
    console.error("❌ Admin logo upload error:", error);
    sendUploadError(res, error, "Failed to upload logo");
  }
};

// POST /api/admin/centers/:id/photos/cover   (field: "image")
export const adminUploadCover = async (req, res) => {
  try {
    if (!req.file?.buffer) return res.status(400).json({ error: "No file uploaded" });

    const center = await findCenter(req.params.id);
    if (!center) return res.status(404).json({ error: "Center not found" });

    const config = getTransformations("banner");
    const result = await uploadToCloudinary(req.file.buffer, "covers", config.transformation);

    await prisma.center.update({ where: { id: center.id }, data: { image: result.secure_url } });

    console.log(`✅ Admin uploaded cover for ${center.name}`);
    res.json({ success: true, imageUrl: result.secure_url });
  } catch (error) {
    console.error("❌ Admin cover upload error:", error);
    sendUploadError(res, error, "Failed to upload cover image");
  }
};

// POST /api/admin/centers/:id/photos/gallery   (field: "image")
export const adminUploadGallery = async (req, res) => {
  let uploadedUrl = null;

  try {
    if (!req.file?.buffer) return res.status(400).json({ error: "No image file provided" });

    const center = await findCenter(req.params.id);
    if (!center) return res.status(404).json({ error: "Center not found" });

    if ((center.gallery || []).length >= GALLERY_LIMIT) {
      return res.status(400).json({ error: `Maximum ${GALLERY_LIMIT} photos allowed` });
    }

    const config = getTransformations("gallery");
    const result = await uploadToCloudinary(req.file.buffer, "gallery", config.transformation);
    uploadedUrl = result.secure_url;

    // Re-check the limit inside a transaction in case of parallel uploads
    const updated = await prisma.$transaction(async (tx) => {
      const current = await tx.center.findUnique({
        where: { id: center.id },
        select: { gallery: true },
      });
      if ((current.gallery || []).length >= GALLERY_LIMIT) {
        throw new Error("Gallery limit reached");
      }
      return tx.center.update({
        where: { id: center.id },
        data: { gallery: { push: uploadedUrl } },
        select: { gallery: true },
      });
    });

    console.log(`✅ Admin added gallery photo for ${center.name} (${updated.gallery.length}/${GALLERY_LIMIT})`);
    res.json({ success: true, imageUrl: uploadedUrl, gallery: updated.gallery });
  } catch (error) {
    console.error("❌ Admin gallery upload error:", error);

    // Remove the uploaded file if saving failed
    if (uploadedUrl) {
      const publicId = getPublicIdFromUrl(uploadedUrl);
      if (publicId) cloudinary.uploader.destroy(publicId).catch(() => {});
    }

    if (error.message === "Gallery limit reached") {
      return res.status(400).json({ error: `Maximum ${GALLERY_LIMIT} photos allowed` });
    }
    sendUploadError(res, error, "Failed to upload gallery photo");
  }
};

// DELETE /api/admin/centers/:id/photos/gallery   (body: { imageUrl })
export const adminDeleteGallery = async (req, res) => {
  try {
    const { imageUrl } = req.body || {};
    if (!imageUrl) return res.status(400).json({ error: "Image URL required" });

    const center = await findCenter(req.params.id);
    if (!center) return res.status(404).json({ error: "Center not found" });

    const gallery = center.gallery || [];
    if (!gallery.includes(imageUrl)) {
      return res.status(404).json({ error: "Image not found in gallery" });
    }

    const updated = await prisma.center.update({
      where: { id: center.id },
      data: { gallery: gallery.filter((url) => url !== imageUrl) },
      select: { gallery: true },
    });

    const publicId = getPublicIdFromUrl(imageUrl);
    if (publicId) {
      cloudinary.uploader.destroy(publicId).catch((err) =>
        console.log("⚠️ Could not delete from Cloudinary:", err.message)
      );
    }

    console.log(`✅ Admin removed gallery photo for ${center.name} (${updated.gallery.length}/${GALLERY_LIMIT})`);
    res.json({ success: true, gallery: updated.gallery });
  } catch (error) {
    console.error("❌ Admin gallery delete error:", error);
    res.status(500).json({ error: "Failed to delete gallery photo" });
  }
};