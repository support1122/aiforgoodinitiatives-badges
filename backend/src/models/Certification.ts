import mongoose, { Document, Schema, Model } from 'mongoose';

export type CertLevel = 'Foundational' | 'Intermediate' | 'Advanced';

export interface ICertification {
  title: string;
  provider: string;
  level: CertLevel;
  duration: string;
  durationHours: number;
  language: string[];
  link: string;
  accreditation: string;
  description: string;
  category: string;
  tags: string[];
  isFree: boolean;
  isPaidCertificate: boolean;
  price?: string;
  logo?: string;
  trending?: boolean;
  featured?: boolean;
  sponsoredRank?: number;
  embedding?: number[];
  scrapedAt: Date;
  lastVerified: Date;
  isActive: boolean;
  clickCount: number;
  enrollCount: number;
  sourceUrl: string;
}

export interface ICertificationDocument extends ICertification, Document {}

export interface ICertificationModel extends Model<ICertificationDocument> {
  getAtlasVectorSearchIndexDefinition(): object;
}

const CertificationSchema = new Schema<ICertificationDocument>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    provider: {
      type: String,
      required: true,
      trim: true,
      enum: [
        'Google Cloud',
        'IBM',
        'AWS',
        'Microsoft',
        'DeepLearning.AI',
        'Kaggle',
        'Harvard University',
        'NVIDIA',
        'Meta',
        'OpenAI',
        'Hugging Face',
        'Fast.ai',
        'Coursera',
        'edX',
        'Udacity',
        'LinkedIn Learning',
        'Databricks',
        'Other',
      ],
    },
    level: {
      type: String,
      required: true,
      enum: ['Foundational', 'Intermediate', 'Advanced'],
    },
    duration: {
      type: String,
      required: true,
      trim: true,
    },
    durationHours: {
      type: Number,
      required: true,
      min: 0,
    },
    language: {
      type: [String],
      default: ['English'],
    },
    link: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    accreditation: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    isFree: {
      type: Boolean,
      default: true,
    },
    isPaidCertificate: {
      type: Boolean,
      default: false,
    },
    price: {
      type: String,
      trim: true,
    },
    logo: {
      type: String,
      trim: true,
    },
    trending: {
      type: Boolean,
      default: false,
    },
    featured: {
      type: Boolean,
      default: false,
    },
    sponsoredRank: {
      type: Number,
      min: 0,
    },
    // 1536-dimensional vector for Atlas Vector Search
    // NOTE: To create the Atlas Vector Search index, go to Atlas UI -> Search Indexes -> Create Index
    // Use the definition returned by getAtlasVectorSearchIndexDefinition()
    embedding: {
      type: [Number],
      select: false, // Don't return by default to save bandwidth
    },
    scrapedAt: {
      type: Date,
      default: Date.now,
    },
    lastVerified: {
      type: Date,
      default: Date.now,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    clickCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    enrollCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    sourceUrl: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Text index for full-text search
CertificationSchema.index(
  { title: 'text', description: 'text', tags: 'text', provider: 'text', category: 'text' },
  {
    weights: { title: 10, tags: 5, category: 3, provider: 3, description: 1 },
    name: 'certifications_text_index',
    language_override: 'lang',
  }
);

// Performance indexes
CertificationSchema.index({ provider: 1 });
CertificationSchema.index({ level: 1 });
CertificationSchema.index({ category: 1 });
CertificationSchema.index({ isFree: 1 });
CertificationSchema.index({ isActive: 1 });
CertificationSchema.index({ trending: 1 });
CertificationSchema.index({ featured: 1 });
CertificationSchema.index({ clickCount: -1 });
CertificationSchema.index({ durationHours: 1 });
CertificationSchema.index({ provider: 1, level: 1 });
CertificationSchema.index({ isActive: 1, isFree: 1 });

// Pre-save hook: auto-generate tags from title + description if empty
CertificationSchema.pre('save', function (next) {
  if (this.tags.length === 0 && (this.title || this.description)) {
    const text = `${this.title} ${this.description}`.toLowerCase();
    const stopWords = new Set([
      'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
      'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'be',
      'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will',
      'would', 'could', 'should', 'may', 'might', 'shall', 'can', 'this',
      'that', 'these', 'those', 'how', 'what', 'when', 'where', 'who', 'why',
      'which', 'learn', 'course', 'certificate', 'certification', 'using',
      'about', 'your', 'you', 'it', 'its', 'into', 'through', 'including',
    ]);

    const aiKeywords = [
      'machine learning', 'deep learning', 'neural network', 'natural language processing',
      'nlp', 'computer vision', 'generative ai', 'llm', 'transformer', 'python',
      'tensorflow', 'pytorch', 'bert', 'gpt', 'reinforcement learning', 'data science',
      'mlops', 'responsible ai', 'ethics', 'cloud', 'deployment', 'fine-tuning',
      'diffusion', 'image generation', 'text classification', 'embeddings',
    ];

    const generatedTags: string[] = [];

    // Check for multi-word keywords first
    for (const keyword of aiKeywords) {
      if (text.includes(keyword)) {
        const tag = keyword
          .split(' ')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ');
        generatedTags.push(tag);
      }
    }

    // Add single meaningful words
    const words = text
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 3 && !stopWords.has(w))
      .slice(0, 5);

    for (const word of words) {
      const tag = word.charAt(0).toUpperCase() + word.slice(1);
      if (!generatedTags.includes(tag)) {
        generatedTags.push(tag);
      }
    }

    this.tags = generatedTags.slice(0, 10);
  }
  next();
});

// Static method: returns the Atlas Vector Search index definition
// IMPORTANT: This index must be created manually via Atlas UI or API
// Atlas UI -> Search Indexes -> Create Search Index -> JSON Editor
CertificationSchema.statics.getAtlasVectorSearchIndexDefinition = function () {
  return {
    name: 'certifications_vector_index',
    type: 'vectorSearch',
    definition: {
      fields: [
        {
          type: 'vector',
          path: 'embedding',
          numDimensions: 1536,
          similarity: 'cosine',
        },
        {
          type: 'filter',
          path: 'isActive',
        },
        {
          type: 'filter',
          path: 'isFree',
        },
        {
          type: 'filter',
          path: 'level',
        },
        {
          type: 'filter',
          path: 'provider',
        },
      ],
    },
  };
};

const Certification = mongoose.model<ICertificationDocument, ICertificationModel>(
  'Certification',
  CertificationSchema
);

export default Certification;
