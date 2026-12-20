import express from "express";
import prisma from "../lib/prisma.js";
import { adminOnly } from "../middleware/admin.middleware.js";
import cloudinary from "../config/cloudinary.js";
import { uploadSingle, handleUploadError } from "../middleware/upload.js";

const router = express.Router();

const CATEGORIES = [
  "EXAM_COACHING", "TECHNOLOGY", "SKILL_DEVELOPMENT", "MANAGEMENT",
  "CAREER_GUIDANCE", "STUDY_TIPS", "INSTITUTE_REVIEWS", "NEWS", "GENERAL",
];
const STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"];

// Frontend still reads blog._id, so mirror id into _id
const toClient = (b) => ({ ...b, _id: b.id });

const slugify = (text = "") =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const readingTimeOf = (content = "") =>
  Math.max(1, Math.ceil(content.split(/\s+/).filter(Boolean).length / 200));

const normalizeTags = (tags) => {
  const list = Array.isArray(tags) ? tags : String(tags || "").split(",");
  return list.map((t) => String(t).trim()).filter(Boolean);
};

// adminOnly can't match /api/blog in its permission map, so check here
const needs = (...perms) => (req, res, next) => {
  if (req.adminRole === "SUPER_ADMIN") return next();
  if (perms.some((p) => req.permissions?.includes(p))) return next();
  return res.status(403).json({ error: "Access denied", required: perms[0] });
};

const LIST_SELECT = {
  id: true, title: true, slug: true, excerpt: true, featuredImage: true,
  category: true, tags: true, publishedAt: true, views: true,
  readingTime: true, authorName: true,
};

// ─── Public ──────────────────────────────────────────────────────────────────

// GET /api/blog
router.get("/", async (req, res) => {
  try {
    const { category, tag, search, featured } = req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));

    if (category && !CATEGORIES.includes(category)) {
      return res.json({
        success: true, blogs: [],
        pagination: { page, limit, total: 0, pages: 1 },
      });
    }

    const where = { status: "PUBLISHED" };
    if (category) where.category = category;
    if (tag) where.tags = { has: tag };
    if (featured !== undefined) where.featured = featured === "true";
    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { excerpt: { contains: search, mode: "insensitive" } },
        { content: { contains: search, mode: "insensitive" } },
      ];
    }

    const [blogs, total] = await Promise.all([
      prisma.blog.findMany({
        where,
        select: LIST_SELECT,
        orderBy: { publishedAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.blog.count({ where }),
    ]);

    res.json({
      success: true,
      blogs: blogs.map(toClient),
      pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (error) {
    console.error("Get blogs error:", error);
    res.status(500).json({ error: "Failed to fetch blogs" });
  }
});

// GET /api/blog/featured
router.get("/featured", async (req, res) => {
  try {
    const blogs = await prisma.blog.findMany({
      where: { status: "PUBLISHED", featured: true },
      select: LIST_SELECT,
      orderBy: { publishedAt: "desc" },
      take: 6,
    });
    res.json({ success: true, blogs: blogs.map(toClient) });
  } catch (error) {
    console.error("Get featured blogs error:", error);
    res.status(500).json({ error: "Failed to fetch featured blogs" });
  }
});

// GET /api/blog/categories
router.get("/categories", async (req, res) => {
  try {
    const groups = await prisma.blog.groupBy({
      by: ["category"],
      where: { status: "PUBLISHED" },
      _count: { _all: true },
    });
    const categories = groups
      .map((g) => ({ name: g.category, count: g._count._all }))
      .sort((a, b) => b.count - a.count);
    res.json({ success: true, categories });
  } catch (error) {
    console.error("Get categories error:", error);
    res.status(500).json({ error: "Failed to fetch categories" });
  }
});

// ─── Admin (must be above /:slug) ────────────────────────────────────────────

// GET /api/blog/admin/list - all posts including drafts
router.get("/admin/list", adminOnly, needs("blog:read", "blog:write"), async (req, res) => {
  try {
    const blogs = await prisma.blog.findMany({
      select: { ...LIST_SELECT, status: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    res.json({ success: true, blogs: blogs.map(toClient) });
  } catch (error) {
    console.error("Admin list blogs error:", error);
    res.status(500).json({ error: "Failed to fetch blogs" });
  }
});

// GET /api/blog/admin/:id - single post for editing (any status)
router.get("/admin/:id", adminOnly, needs("blog:read", "blog:write"), async (req, res) => {
  try {
    const blog = await prisma.blog.findUnique({ where: { id: req.params.id } });
    if (!blog) return res.status(404).json({ error: "Blog not found" });
    res.json({ success: true, blog: toClient(blog) });
  } catch (error) {
    console.error("Admin get blog error:", error);
    res.status(500).json({ error: "Failed to fetch blog" });
  }
});

// ─── Public: single post ─────────────────────────────────────────────────────

// GET /api/blog/:slug
router.get("/:slug", async (req, res) => {
  try {
    const blog = await prisma.blog.findFirst({
      where: { slug: req.params.slug, status: "PUBLISHED" },
    });
    if (!blog) return res.status(404).json({ error: "Blog not found" });

    await prisma.blog.update({
      where: { id: blog.id },
      data: { views: { increment: 1 } },
    });

    const relatedPosts = await prisma.blog.findMany({
      where: { id: { not: blog.id }, category: blog.category, status: "PUBLISHED" },
      select: {
        id: true, title: true, slug: true, excerpt: true,
        featuredImage: true, publishedAt: true, readingTime: true,
      },
      orderBy: { publishedAt: "desc" },
      take: 3,
    });

    res.json({
      success: true,
      blog: toClient(blog),
      relatedPosts: relatedPosts.map(toClient),
    });
  } catch (error) {
    console.error("Get blog error:", error);
    res.status(500).json({ error: "Failed to fetch blog" });
  }
});

// POST /api/blog/:id/like
router.post("/:id/like", async (req, res) => {
  try {
    const blog = await prisma.blog.update({
      where: { id: req.params.id },
      data: { likes: { increment: 1 } },
      select: { likes: true },
    });
    res.json({ success: true, likes: blog.likes });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ error: "Blog not found" });
    console.error("Like blog error:", error);
    res.status(500).json({ error: "Failed to like blog" });
  }
});

// ─── Admin writes ────────────────────────────────────────────────────────────

// POST /api/blog/upload - featured image upload
router.post("/upload", adminOnly, needs("blog:write"), uploadSingle, handleUploadError, async (req, res) => {
  try {
    if (!req.file?.buffer) return res.status(400).json({ error: "No image file provided" });

    const result = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("Upload timeout after 30 seconds")), 30000);
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "blog",
          resource_type: "image",
          transformation: [
            { width: 1200, crop: "limit" },
            { quality: "auto:good" },
            { fetch_format: "auto" },
          ],
        },
        (error, result) => {
          clearTimeout(timeout);
          if (error) reject(error);
          else resolve(result);
        }
      );
      uploadStream.end(req.file.buffer);
    });

    res.json({ success: true, url: result.secure_url });
  } catch (error) {
    console.error("Blog image upload error:", error);
    if (error.message?.includes("timeout")) return res.status(408).json({ error: "Upload timeout — please try again" });
    res.status(500).json({ error: "Image upload failed" });
  }
});

// POST /api/blog
router.post("/", adminOnly, needs("blog:write"), async (req, res) => {
  try {
    const b = req.body;
    const title = String(b.title || "").trim();
    const content = String(b.content || "");
    const excerpt = b.excerpt ? String(b.excerpt).trim() : null;

    if (!title) return res.status(400).json({ error: "Title is required" });
    if (title.length > 200) return res.status(400).json({ error: "Title must be 200 characters or fewer" });
    if (!content.trim()) return res.status(400).json({ error: "Content is required" });
    if (excerpt && excerpt.length > 300) return res.status(400).json({ error: "Excerpt must be 300 characters or fewer" });

    const category = b.category || "GENERAL";
    const status = b.status || "DRAFT";
    if (!CATEGORIES.includes(category)) return res.status(400).json({ error: "Invalid category" });
    if (!STATUSES.includes(status)) return res.status(400).json({ error: "Invalid status" });

    const slug = slugify(b.slug || title);
    if (!slug) return res.status(400).json({ error: "Invalid slug" });

    const author = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { name: true },
    });

    const blog = await prisma.blog.create({
      data: {
        title,
        slug,
        excerpt,
        content,
        featuredImage: b.featuredImage || null,
        category,
        tags: normalizeTags(b.tags),
        status,
        publishedAt: status === "PUBLISHED" ? new Date() : null,
        readingTime: readingTimeOf(content),
        metaTitle: (b.metaTitle || title).slice(0, 60),
        metaDescription: (b.metaDescription || excerpt || "").slice(0, 160) || null,
        featured: Boolean(b.featured),
        authorId: req.userId,
        authorName: author?.name || "Inscovia Team",
      },
    });

    res.status(201).json({
      success: true,
      message: "Blog created successfully",
      blog: toClient(blog),
    });
  } catch (error) {
    if (error.code === "P2002") return res.status(400).json({ error: "Slug already exists" });
    console.error("Create blog error:", error);
    res.status(500).json({ error: "Failed to create blog" });
  }
});

// PUT /api/blog/:id
router.put("/:id", adminOnly, needs("blog:write"), async (req, res) => {
  try {
    const existing = await prisma.blog.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: "Blog not found" });

    const b = req.body;
    const data = {};

    if (b.title !== undefined) {
      const t = String(b.title).trim();
      if (!t || t.length > 200) return res.status(400).json({ error: "Title must be 1-200 characters" });
      data.title = t;
    }
    if (b.slug !== undefined) {
      const s = slugify(b.slug);
      if (!s) return res.status(400).json({ error: "Invalid slug" });
      data.slug = s;
    }
    if (b.excerpt !== undefined) {
      const e = b.excerpt ? String(b.excerpt).trim() : null;
      if (e && e.length > 300) return res.status(400).json({ error: "Excerpt must be 300 characters or fewer" });
      data.excerpt = e;
    }
    if (b.content !== undefined) {
      if (!String(b.content).trim()) return res.status(400).json({ error: "Content is required" });
      data.content = String(b.content);
      data.readingTime = readingTimeOf(data.content);
    }
    if (b.featuredImage !== undefined) data.featuredImage = b.featuredImage || null;
    if (b.category !== undefined) {
      if (!CATEGORIES.includes(b.category)) return res.status(400).json({ error: "Invalid category" });
      data.category = b.category;
    }
    if (b.status !== undefined) {
      if (!STATUSES.includes(b.status)) return res.status(400).json({ error: "Invalid status" });
      data.status = b.status;
      if (b.status === "PUBLISHED" && !existing.publishedAt) data.publishedAt = new Date();
    }
    if (b.tags !== undefined) data.tags = normalizeTags(b.tags);
    if (b.metaTitle !== undefined) data.metaTitle = String(b.metaTitle || "").slice(0, 60) || null;
    if (b.metaDescription !== undefined) data.metaDescription = String(b.metaDescription || "").slice(0, 160) || null;
    if (b.featured !== undefined) data.featured = Boolean(b.featured);

    const blog = await prisma.blog.update({ where: { id: req.params.id }, data });

    res.json({ success: true, message: "Blog updated successfully", blog: toClient(blog) });
  } catch (error) {
    if (error.code === "P2002") return res.status(400).json({ error: "Slug already exists" });
    console.error("Update blog error:", error);
    res.status(500).json({ error: "Failed to update blog" });
  }
});

// DELETE /api/blog/:id
router.delete("/:id", adminOnly, needs("blog:write"), async (req, res) => {
  try {
    await prisma.blog.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: "Blog deleted successfully" });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ error: "Blog not found" });
    console.error("Delete blog error:", error);
    res.status(500).json({ error: "Failed to delete blog" });
  }
});

export default router;