import mongoose, { Document, Schema } from 'mongoose';

export interface IUser {
  clerkId: string;
  email: string;
  name: string;
  avatar?: string;
  bookmarks: mongoose.Types.ObjectId[];
  completedCertifications: mongoose.Types.ObjectId[];
  inProgressCertifications: mongoose.Types.ObjectId[];
  learningGoal?: string;
  skillLevel?: 'beginner' | 'intermediate' | 'advanced';
  preferredProviders?: string[];
  createdAt: Date;
  lastActiveAt: Date;
}

export interface IUserDocument extends IUser, Document {}

const UserSchema = new Schema<IUserDocument>(
  {
    clerkId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    avatar: {
      type: String,
      trim: true,
    },
    bookmarks: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Certification',
      },
    ],
    completedCertifications: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Certification',
      },
    ],
    inProgressCertifications: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Certification',
      },
    ],
    learningGoal: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    skillLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
    },
    preferredProviders: {
      type: [String],
      default: [],
    },
    lastActiveAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

UserSchema.index({ email: 1 });
UserSchema.index({ lastActiveAt: -1 });

// Update lastActiveAt on each save
UserSchema.pre('save', function (next) {
  this.lastActiveAt = new Date();
  next();
});

const User = mongoose.model<IUserDocument>('User', UserSchema);

export default User;
