import { Router, Request, Response } from 'express';
import mongoose, { FilterQuery } from 'mongoose';
import { z } from 'zod';
import Certification from '../models/Certification';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { generateEmbedding } from '../services/aiService';
import logger from '../config/logger';

const router = Router();

// Validation schemas
const ListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(200).optional(),
  level: z.enum(['Foundational', 'Intermediate', 'Advanced']).optional(),
  provider: z.string().max(100).optional(),
  category: z.string().max(100).optional(),
  duration: z.enum(['short', 'medium', 'long']).optional(), // <5h, 5-20h, >20h
  isFree: z.enum(['true', 'false']).optional(),
  sort: z.enum(['newest', 'popular', 'trending', 'az', 'za', 'duration_asc', 'duration_desc']).default('popular'),
});

const SemanticSearchSchema = z.object({
  q: z.string().min(1).max(500),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  isFree: z.enum(['true', 'false']).optional(),
  level: z.enum(['Foundational', 'Intermediate', 'Advanced']).optional(),
});

// GET /api/certifications - List with filtering, pagination, text search
router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const query = ListQuerySchema.parse(req.query);
    const skip = (query.page - 1) * query.limit;

    // Build filter
    const filter: FilterQuery<typeof Certification> = { isActive: true };

    if (query.level) filter.level = query.level;
    if (query.provider) filter.provider = { $regex: query.provider, $options: 'i' };
    if (query.category) filter.category = { $regex: query.category, $options: 'i' };
    if (query.isFree !== undefined) filter.isFree = query.isFree === 'true';

    if (query.duration) {
      if (query.duration === 'short') filter.durationHours = { $lt: 5 };
      else if (query.duration === 'medium') filter.durationHours = { $gte: 5, $lte: 20 };
      else if (query.duration === 'long') filter.durationHours = { $gt: 20 };
    }

    // Sort options
    let sortOptions: Record<string, 1 | -1 | mongoose.SortOrder> = {};
    switch (query.sort) {
      case 'newest':
        sortOptions = { scrapedAt: -1 };
        break;
      case 'popular':
        sortOptions = { clickCount: -1, enrollCount: -1 };
        break;
      case 'trending':
        sortOptions = { trending: -1, clickCount: -1 };
        break;
      case 'az':
        sortOptions = { title: 1 };
        break;
      case 'za':
        sortOptions = { title: -1 };
        break;
      case 'duration_asc':
        sortOptions = { durationHours: 1 };
        break;
      case 'duration_desc':
        sortOptions = { durationHours: -1 };
        break;
      default:
        sortOptions = { clickCount: -1 };
    }

    let certQuery;

    if (query.search && query.search.trim()) {
      // Full-text search using $text index
      filter.$text = { $search: query.search };
      certQuery = Certification.find(filter, { score: { $meta: 'textScore' } }).sort({
        score: { $meta: 'textScore' },
        ...sortOptions,
      });
    } else {
      certQuery = Certification.find(filter).sort(sortOptions);
    }

    const [data, total] = await Promise.all([
      certQuery
        .skip(skip)
        .limit(query.limit)
        .select('-embedding -__v')
        .lean(),
      Certification.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data,
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
    });
  })
);

// GET /api/certifications/providers - Unique providers with counts
router.get(
  '/providers',
  asyncHandler(async (_req: Request, res: Response) => {
    const providers = await Certification.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$provider',
          count: { $sum: 1 },
          freeCount: { $sum: { $cond: ['$isFree', 1, 0] } },
          logo: { $first: '$logo' },
        },
      },
      { $sort: { count: -1 } },
      {
        $project: {
          _id: 0,
          provider: '$_id',
          count: 1,
          freeCount: 1,
          logo: 1,
        },
      },
    ]);

    res.json({ success: true, data: providers });
  })
);

// GET /api/certifications/categories - Unique categories with counts
router.get(
  '/categories',
  asyncHandler(async (_req: Request, res: Response) => {
    const categories = await Certification.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          levels: { $addToSet: '$level' },
        },
      },
      { $sort: { count: -1 } },
      {
        $project: {
          _id: 0,
          category: '$_id',
          count: 1,
          levels: 1,
        },
      },
    ]);

    res.json({ success: true, data: categories });
  })
);

// GET /api/certifications/trending - Top 12 trending
router.get(
  '/trending',
  asyncHandler(async (_req: Request, res: Response) => {
    const trending = await Certification.find({
      isActive: true,
      $or: [{ trending: true }, { clickCount: { $gt: 0 } }],
    })
      .sort({ trending: -1, clickCount: -1, enrollCount: -1 })
      .limit(12)
      .select('-embedding -__v')
      .lean();

    res.json({ success: true, data: trending });
  })
);

// GET /api/certifications/search/semantic - Atlas Vector Search
router.get(
  '/search/semantic',
  asyncHandler(async (req: Request, res: Response) => {
    const query = SemanticSearchSchema.parse(req.query);

    logger.info('Semantic search request', { query: query.q });

    // Generate embedding for the query
    const queryEmbedding = await generateEmbedding(query.q);

    // Build pre-filter for Atlas Vector Search
    const preFilter: Record<string, unknown> = { isActive: { $eq: true } };
    if (query.isFree !== undefined) preFilter.isFree = { $eq: query.isFree === 'true' };
    if (query.level) preFilter.level = { $eq: query.level };

    // Atlas Vector Search aggregation pipeline
    const results = await Certification.aggregate([
      {
        $vectorSearch: {
          index: 'certifications_vector_index',
          path: 'embedding',
          queryVector: queryEmbedding,
          numCandidates: query.limit * 10,
          limit: query.limit,
          filter: preFilter,
        },
      },
      {
        $addFields: {
          score: { $meta: 'vectorSearchScore' },
        },
      },
      {
        $project: {
          embedding: 0,
          __v: 0,
        },
      },
    ]);

    res.json({
      success: true,
      data: results,
      query: query.q,
      total: results.length,
    });
  })
);

// GET /api/certifications/:id - Single certification
router.get(
  '/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('Invalid certification ID', 400);
    }

    const cert = await Certification.findByIdAndUpdate(
      id,
      { $inc: { clickCount: 1 } },
      { new: true }
    )
      .select('-embedding -__v')
      .lean();

    if (!cert) {
      throw new AppError('Certification not found', 404);
    }

    // Get related certifications
    const related = await Certification.find({
      _id: { $ne: cert._id },
      isActive: true,
      $or: [
        { provider: cert.provider },
        { category: cert.category },
        { level: cert.level },
      ],
    })
      .limit(4)
      .select('title provider level duration isFree logo category')
      .lean();

    res.json({ success: true, data: cert, related });
  })
);

// POST /api/certifications/:id/enroll - Track enrollment
router.post(
  '/:id/enroll',
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('Invalid certification ID', 400);
    }

    const cert = await Certification.findByIdAndUpdate(
      id,
      { $inc: { enrollCount: 1 } },
      { new: true }
    )
      .select('title link enrollCount')
      .lean();

    if (!cert) {
      throw new AppError('Certification not found', 404);
    }

    logger.info('Enrollment tracked', { certId: id, title: cert.title });

    res.json({
      success: true,
      message: 'Enrollment tracked',
      enrollmentLink: cert.link,
      enrollCount: cert.enrollCount,
    });
  })
);

export default router;
