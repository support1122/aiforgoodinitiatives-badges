import { Router, Request, Response } from 'express';
import { z } from 'zod';
import Certification, { ICertification } from '../models/Certification';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import {
  generateLearningPath,
  generateRecommendations,
  chatWithAdvisor,
  enhanceDescription,
  generateEmbedding,
} from '../services/aiService';
import { optionalAuth } from '../middleware/auth';
import logger from '../config/logger';

const router = Router();

// Apply optional auth to all AI routes
router.use(optionalAuth);

// Validation schemas
const LearningPathSchema = z.object({
  goal: z.string().min(10).max(1000),
  currentLevel: z.enum(['beginner', 'intermediate', 'advanced']),
  timeAvailable: z.string().min(1).max(100),
});

const RecommendSchema = z.object({
  userId: z.string().optional(),
  interests: z.array(z.string().max(100)).min(1).max(10),
  level: z.enum(['beginner', 'intermediate', 'advanced']),
});

const ChatSchema = z.object({
  message: z.string().min(1).max(2000),
  conversationHistory: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(5000),
      })
    )
    .max(20)
    .default([]),
});

const DescribeSchema = z.object({
  certificationId: z.string().min(1),
});

// POST /api/ai/learning-path
router.post(
  '/learning-path',
  asyncHandler(async (req: Request, res: Response) => {
    const body = LearningPathSchema.parse(req.body);

    logger.info('Learning path request', {
      goal: body.goal.slice(0, 100),
      level: body.currentLevel,
      userId: req.auth?.userId,
    });

    // Map beginner/intermediate/advanced to Foundational/Intermediate/Advanced
    const levelMap: Record<string, string> = {
      beginner: 'Foundational',
      intermediate: 'Intermediate',
      advanced: 'Advanced',
    };
    const certLevel = levelMap[body.currentLevel];

    // Fetch relevant certifications based on current level and above
    const levelOrder = ['Foundational', 'Intermediate', 'Advanced'];
    const startIndex = levelOrder.indexOf(certLevel);
    const relevantLevels = levelOrder.slice(startIndex);

    const certs = await Certification.find({
      isActive: true,
      level: { $in: relevantLevels },
    })
      .sort({ clickCount: -1 })
      .limit(40)
      .select('title provider level duration durationHours category description isFree tags')
      .lean();

    if (certs.length === 0) {
      throw new AppError('No certifications found in the database', 404);
    }

    const learningPath = await generateLearningPath(
      body.goal,
      body.currentLevel,
      body.timeAvailable,
      certs
    );

    res.json({ success: true, data: learningPath });
  })
);

// POST /api/ai/recommend
router.post(
  '/recommend',
  asyncHandler(async (req: Request, res: Response) => {
    const body = RecommendSchema.parse(req.body);

    logger.info('Recommendation request', {
      interests: body.interests,
      level: body.level,
      userId: body.userId || req.auth?.userId,
    });

    // Build interest-based search query
    const interestQuery = body.interests.join(' ');

    // Map level
    const levelMap: Record<string, string[]> = {
      beginner: ['Foundational'],
      intermediate: ['Foundational', 'Intermediate'],
      advanced: ['Intermediate', 'Advanced'],
    };

    const certs = await Certification.find({
      isActive: true,
      level: { $in: levelMap[body.level] },
      $text: { $search: interestQuery },
    })
      .sort({ score: { $meta: 'textScore' }, clickCount: -1 })
      .limit(40)
      .select('title provider level duration category description isFree tags')
      .lean();

    // Fallback: if text search returns too few, get popular ones
    const certsToUse =
      certs.length >= 10
        ? certs
        : await Certification.find({
            isActive: true,
            level: { $in: levelMap[body.level] },
          })
            .sort({ clickCount: -1, trending: -1 })
            .limit(40)
            .select('title provider level duration category description isFree tags')
            .lean();

    const recommendations = await generateRecommendations(
      body.interests,
      body.level,
      certsToUse
    );

    res.json({ success: true, data: recommendations });
  })
);

// POST /api/ai/chat
router.post(
  '/chat',
  asyncHandler(async (req: Request, res: Response) => {
    const body = ChatSchema.parse(req.body);

    logger.info('Chat request', {
      messageLength: body.message.length,
      historyLength: body.conversationHistory.length,
      userId: req.auth?.userId,
    });

    // Find relevant certifications based on the message
    let relevantCerts: Awaited<ReturnType<typeof Certification.find>> = [];

    if (body.message.trim().length > 0) {
      try {
        relevantCerts = await Certification.find({
          isActive: true,
          $text: { $search: body.message },
        })
          .sort({ score: { $meta: 'textScore' } })
          .limit(8)
          .select('title provider level duration category description isFree link')
          .lean();
      } catch {
        // Text search might fail if no text index — fallback to popular
        relevantCerts = await Certification.find({ isActive: true })
          .sort({ clickCount: -1 })
          .limit(8)
          .select('title provider level duration category description isFree link')
          .lean();
      }
    }

    const reply = await chatWithAdvisor(
      body.message,
      body.conversationHistory as { role: 'user' | 'assistant'; content: string }[],
      relevantCerts as Partial<ICertification>[]
    );

    res.json({
      success: true,
      data: {
        role: 'assistant',
        content: reply,
      },
    });
  })
);

// POST /api/ai/describe - Generate enhanced AI description for a cert
router.post(
  '/describe',
  asyncHandler(async (req: Request, res: Response) => {
    const body = DescribeSchema.parse(req.body);

    const cert = await Certification.findById(body.certificationId)
      .select('title provider level category duration description tags isFree')
      .lean();

    if (!cert) {
      throw new AppError('Certification not found', 404);
    }

    logger.info('Enhance description request', {
      certId: body.certificationId,
      title: cert.title,
    });

    const enhancedDescription = await enhanceDescription(cert);

    // Optionally save the enhanced description back
    await Certification.findByIdAndUpdate(body.certificationId, {
      description: enhancedDescription,
    });

    res.json({
      success: true,
      data: {
        certificationId: body.certificationId,
        originalDescription: cert.description,
        enhancedDescription,
      },
    });
  })
);

// POST /api/ai/embed - Generate and store embeddings for a cert (admin utility)
router.post(
  '/embed/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const cert = await Certification.findById(req.params.id)
      .select('title description tags category provider')
      .lean();

    if (!cert) {
      throw new AppError('Certification not found', 404);
    }

    const textToEmbed = `${cert.title} ${cert.description} ${cert.category} ${(cert.tags || []).join(' ')} ${cert.provider}`;
    const embedding = await generateEmbedding(textToEmbed);

    await Certification.findByIdAndUpdate(req.params.id, { embedding });

    logger.info('Embedding generated and stored', {
      certId: req.params.id,
      dimensions: embedding.length,
    });

    res.json({
      success: true,
      message: 'Embedding generated and stored',
      dimensions: embedding.length,
    });
  })
);

export default router;
