import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import User from '../models/User';
import Certification from '../models/Certification';
import { requireAuth } from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import logger from '../config/logger';

const router = Router();

// All user routes require authentication
router.use(requireAuth);

// Validation schemas
const UpdateProfileSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  learningGoal: z.string().max(1000).optional(),
  skillLevel: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  preferredProviders: z.array(z.string().max(100)).max(10).optional(),
});

const ProgressSchema = z.object({
  status: z.enum(['inProgress', 'completed', 'none']),
});

// GET /api/users/me - Get or create user profile
router.get(
  '/me',
  asyncHandler(async (req: Request, res: Response) => {
    const clerkId = req.auth!.userId;

    let user = await User.findOne({ clerkId })
      .populate('bookmarks', 'title provider level duration isFree logo category link')
      .populate('completedCertifications', 'title provider level logo')
      .populate('inProgressCertifications', 'title provider level logo')
      .lean();

    if (!user) {
      // Create a minimal user record on first access
      // Full profile info comes from Clerk; we store just what we need
      const newUser = new User({
        clerkId,
        email: `user_${clerkId}@placeholder.com`, // Will be updated on PUT
        name: 'New User',
        bookmarks: [],
        completedCertifications: [],
        inProgressCertifications: [],
      });
      await newUser.save();
      user = newUser.toObject() as unknown as typeof user;
      logger.info('Created new user profile', { clerkId });
    } else {
      // Update lastActiveAt
      await User.findOneAndUpdate({ clerkId }, { lastActiveAt: new Date() });
    }

    res.json({ success: true, data: user });
  })
);

// PUT /api/users/me - Update user profile
router.put(
  '/me',
  asyncHandler(async (req: Request, res: Response) => {
    const clerkId = req.auth!.userId;
    const body = UpdateProfileSchema.parse(req.body);

    const user = await User.findOneAndUpdate(
      { clerkId },
      { $set: { ...body, lastActiveAt: new Date() } },
      { new: true, upsert: true, runValidators: true }
    )
      .select('-__v')
      .lean();

    logger.info('Updated user profile', { clerkId, updates: Object.keys(body) });

    res.json({ success: true, data: user });
  })
);

// POST /api/users/bookmarks/:certId - Add bookmark
router.post(
  '/bookmarks/:certId',
  asyncHandler(async (req: Request, res: Response) => {
    const clerkId = req.auth!.userId;
    const { certId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(certId)) {
      throw new AppError('Invalid certification ID', 400);
    }

    // Verify certification exists
    const cert = await Certification.findById(certId).select('_id title').lean();
    if (!cert) {
      throw new AppError('Certification not found', 404);
    }

    const user = await User.findOneAndUpdate(
      { clerkId },
      {
        $addToSet: { bookmarks: new mongoose.Types.ObjectId(certId) },
        $set: { lastActiveAt: new Date() },
      },
      { new: true, upsert: true }
    )
      .select('bookmarks')
      .lean();

    logger.info('Bookmark added', { clerkId, certId, title: cert.title });

    res.json({
      success: true,
      message: 'Bookmark added',
      bookmarkCount: user?.bookmarks?.length || 0,
    });
  })
);

// DELETE /api/users/bookmarks/:certId - Remove bookmark
router.delete(
  '/bookmarks/:certId',
  asyncHandler(async (req: Request, res: Response) => {
    const clerkId = req.auth!.userId;
    const { certId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(certId)) {
      throw new AppError('Invalid certification ID', 400);
    }

    const user = await User.findOneAndUpdate(
      { clerkId },
      {
        $pull: { bookmarks: new mongoose.Types.ObjectId(certId) },
        $set: { lastActiveAt: new Date() },
      },
      { new: true }
    )
      .select('bookmarks')
      .lean();

    if (!user) {
      throw new AppError('User not found', 404);
    }

    logger.info('Bookmark removed', { clerkId, certId });

    res.json({
      success: true,
      message: 'Bookmark removed',
      bookmarkCount: user?.bookmarks?.length || 0,
    });
  })
);

// GET /api/users/bookmarks - Get all bookmarked certifications (populated)
router.get(
  '/bookmarks',
  asyncHandler(async (req: Request, res: Response) => {
    const clerkId = req.auth!.userId;

    const user = await User.findOne({ clerkId })
      .populate({
        path: 'bookmarks',
        select: 'title provider level duration isFree logo category link accreditation description',
        match: { isActive: true },
      })
      .select('bookmarks')
      .lean();

    if (!user) {
      res.json({ success: true, data: [] });
      return;
    }

    res.json({ success: true, data: user.bookmarks || [] });
  })
);

// POST /api/users/progress/:certId - Update cert progress status
router.post(
  '/progress/:certId',
  asyncHandler(async (req: Request, res: Response) => {
    const clerkId = req.auth!.userId;
    const { certId } = req.params;
    const { status } = ProgressSchema.parse(req.body);

    if (!mongoose.Types.ObjectId.isValid(certId)) {
      throw new AppError('Invalid certification ID', 400);
    }

    const cert = await Certification.findById(certId).select('_id title').lean();
    if (!cert) {
      throw new AppError('Certification not found', 404);
    }

    const certObjectId = new mongoose.Types.ObjectId(certId);

    // Remove from both arrays first, then add to correct one
    const update: mongoose.UpdateQuery<typeof User> = {
      $pull: {
        inProgressCertifications: certObjectId,
        completedCertifications: certObjectId,
      },
      $set: { lastActiveAt: new Date() },
    };

    await User.findOneAndUpdate({ clerkId }, update, { upsert: true });

    // Now add to correct array if not 'none'
    if (status !== 'none') {
      const addField =
        status === 'inProgress' ? 'inProgressCertifications' : 'completedCertifications';
      await User.findOneAndUpdate(
        { clerkId },
        { $addToSet: { [addField]: certObjectId } }
      );
    }

    logger.info('Progress updated', { clerkId, certId, status, title: cert.title });

    res.json({
      success: true,
      message: `Certification marked as ${status}`,
      certId,
      status,
    });
  })
);

// GET /api/users/progress - Get all progress
router.get(
  '/progress',
  asyncHandler(async (req: Request, res: Response) => {
    const clerkId = req.auth!.userId;

    const user = await User.findOne({ clerkId })
      .populate({
        path: 'inProgressCertifications',
        select: 'title provider level duration isFree logo category link',
        match: { isActive: true },
      })
      .populate({
        path: 'completedCertifications',
        select: 'title provider level duration isFree logo category link accreditation',
        match: { isActive: true },
      })
      .select('inProgressCertifications completedCertifications')
      .lean();

    if (!user) {
      res.json({
        success: true,
        data: {
          inProgress: [],
          completed: [],
        },
      });
      return;
    }

    res.json({
      success: true,
      data: {
        inProgress: user.inProgressCertifications || [],
        completed: user.completedCertifications || [],
        totalCompleted: (user.completedCertifications || []).length,
        totalInProgress: (user.inProgressCertifications || []).length,
      },
    });
  })
);

export default router;
