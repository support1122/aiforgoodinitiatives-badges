/**
 * Migration script: imports static certification data into MongoDB.
 * Run with: npm run migrate
 *
 * This is a one-time idempotent migration. Running it multiple times is safe
 * (uses upsert by link). It imports all courses from the frontend static data.ts
 * and the extended known-courses from scrapers.
 */

import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from '../config/database';
import Certification from '../models/Certification';
import logger from '../config/logger';

// ─── Static Certification Data ────────────────────────────────────────────────
// Inlined from frontend src/data.ts (converted to backend ICertification shape)

const LOGOS = {
  googleCloud: 'https://www.gstatic.com/images/branding/product/2x/googleg_48dp.png',
  ibm: 'https://upload.wikimedia.org/wikipedia/commons/5/51/IBM_logo.svg',
  deeplearningai: 'https://www.deeplearning.ai/favicon.ico',
  microsoft: 'https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg',
  aws: 'https://upload.wikimedia.org/wikipedia/commons/9/93/Amazon_Web_Services_Logo.svg',
  harvard: 'https://upload.wikimedia.org/wikipedia/commons/7/70/Harvard_University_logo.svg',
  kaggle: 'https://www.vectorlogo.zone/logos/kaggle/kaggle-icon.svg',
  nvidia: 'https://upload.wikimedia.org/wikipedia/commons/2/21/Nvidia_logo.svg',
  huggingface: 'https://huggingface.co/front/assets/huggingface_logo.svg',
  coursera: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/97/Coursera-Logo_600x600.svg/200px-Coursera-Logo_600x600.svg.png',
  linkedin: 'https://upload.wikimedia.org/wikipedia/commons/c/ca/LinkedIn_logo_initials.png',
};

type Level = 'Foundational' | 'Intermediate' | 'Advanced';

interface StaticCert {
  title: string;
  provider: string;
  level: Level;
  duration: string;
  durationHours: number;
  language: string[];
  link: string;
  accreditation: string;
  description: string;
  category: string;
  tags: string[];
  isFree: boolean;
  isPaidCertificate?: boolean;
  price?: string;
  logo?: string;
  trending?: boolean;
  featured?: boolean;
  sourceUrl: string;
}

const now = new Date();

const STATIC_CERTIFICATIONS: StaticCert[] = [
  // ── Google Cloud ──────────────────────────────────────────────────────────
  {
    title: 'Introduction to Generative AI', provider: 'Google Cloud', level: 'Foundational',
    duration: '1 hour', durationHours: 1, language: ['English'],
    link: 'https://www.cloudskillsboost.google/course_templates/539',
    accreditation: 'Google Cloud Skill Badge',
    description: 'Learn the basics of Generative AI and how it differs from traditional machine learning. Understand GenAI use cases and Google\'s approach to responsible AI.',
    category: 'Generative AI', tags: ['GenAI', 'Cloud', 'Intro', 'Google Cloud'],
    isFree: true, trending: true, logo: LOGOS.googleCloud, sourceUrl: 'https://cloudskillsboost.google',
  },
  {
    title: 'Introduction to Large Language Models', provider: 'Google Cloud', level: 'Foundational',
    duration: '1 hour', durationHours: 1, language: ['English'],
    link: 'https://www.cloudskillsboost.google/course_templates/540',
    accreditation: 'Google Cloud Skill Badge',
    description: 'Explore what large language models (LLM) are and the use cases where they can be applied. Learn about prompt tuning, fine-tuning, and responsible deployment.',
    category: 'Generative AI', tags: ['LLM', 'NLP', 'Cloud', 'Google Cloud'],
    isFree: true, logo: LOGOS.googleCloud, sourceUrl: 'https://cloudskillsboost.google',
  },
  {
    title: 'Introduction to Responsible AI', provider: 'Google Cloud', level: 'Foundational',
    duration: '1 hour', durationHours: 1, language: ['English'],
    link: 'https://www.cloudskillsboost.google/course_templates/554',
    accreditation: 'Google Cloud Skill Badge',
    description: 'Learn what responsible AI is and how Google implements it in their products. Discover the seven principles of responsible AI.',
    category: 'AI Ethics', tags: ['Ethics', 'Responsible AI', 'Google Cloud'],
    isFree: true, logo: LOGOS.googleCloud, sourceUrl: 'https://cloudskillsboost.google',
  },
  {
    title: 'Introduction to Image Generation', provider: 'Google Cloud', level: 'Foundational',
    duration: '1 hour', durationHours: 1, language: ['English'],
    link: 'https://www.cloudskillsboost.google/course_templates/541',
    accreditation: 'Google Cloud Skill Badge',
    description: 'Introduction to diffusion models and how to train them for image generation. Understand the architecture behind modern AI image generation systems.',
    category: 'Generative AI', tags: ['Computer Vision', 'Diffusion', 'GenAI', 'Google Cloud'],
    isFree: true, logo: LOGOS.googleCloud, sourceUrl: 'https://cloudskillsboost.google',
  },
  {
    title: 'Encoder-Decoder Architecture', provider: 'Google Cloud', level: 'Intermediate',
    duration: '2 hours', durationHours: 2, language: ['English'],
    link: 'https://www.cloudskillsboost.google/course_templates/543',
    accreditation: 'Google Cloud Skill Badge',
    description: 'Learn about the encoder-decoder architecture, a powerful sequence-to-sequence machine learning model used in translation, summarization, and more.',
    category: 'Deep Learning', tags: ['Architecture', 'Seq2Seq', 'NLP', 'Deep Learning'],
    isFree: true, logo: LOGOS.googleCloud, sourceUrl: 'https://cloudskillsboost.google',
  },
  {
    title: 'Attention Mechanism', provider: 'Google Cloud', level: 'Intermediate',
    duration: '2 hours', durationHours: 2, language: ['English'],
    link: 'https://www.cloudskillsboost.google/course_templates/545',
    accreditation: 'Google Cloud Skill Badge',
    description: 'Learn how attention works and how it improves the performance of neural networks. Understand self-attention and its role in transformer architectures.',
    category: 'Deep Learning', tags: ['Attention', 'Transformers', 'Deep Learning'],
    isFree: true, logo: LOGOS.googleCloud, sourceUrl: 'https://cloudskillsboost.google',
  },
  {
    title: 'Transformer Models and BERT', provider: 'Google Cloud', level: 'Intermediate',
    duration: '2 hours', durationHours: 2, language: ['English'],
    link: 'https://www.cloudskillsboost.google/course_templates/546',
    accreditation: 'Google Cloud Skill Badge',
    description: 'Learn about the Transformer architecture and the BERT model. Understand how BERT is pre-trained and fine-tuned for various NLP tasks.',
    category: 'Deep Learning', tags: ['BERT', 'Transformers', 'NLP'],
    isFree: true, logo: LOGOS.googleCloud, sourceUrl: 'https://cloudskillsboost.google',
  },
  {
    title: 'Introduction to Vertex AI', provider: 'Google Cloud', level: 'Intermediate',
    duration: '5 hours', durationHours: 5, language: ['English'],
    link: 'https://www.cloudskillsboost.google/paths/183',
    accreditation: 'Google Cloud Skill Badge',
    description: 'Learn how to use Vertex AI to build, deploy, and scale ML models. Covers model training, evaluation, and deployment in the Google Cloud ecosystem.',
    category: 'MLOps', tags: ['Vertex AI', 'Cloud ML', 'GCP', 'MLOps'],
    isFree: true, logo: LOGOS.googleCloud, sourceUrl: 'https://cloudskillsboost.google',
  },
  {
    title: 'Machine Learning Crash Course', provider: 'Google Cloud', level: 'Intermediate',
    duration: '15 hours', durationHours: 15, language: ['English'],
    link: 'https://developers.google.com/machine-learning/crash-course',
    accreditation: 'Google Developers',
    description: 'A practical introduction to machine learning using TensorFlow. Learn gradient descent, neural networks, classification, regularization, and more with interactive exercises.',
    category: 'Core ML', tags: ['TensorFlow', 'Python', 'ML', 'Fundamentals'],
    isFree: true, trending: true, logo: LOGOS.googleCloud, sourceUrl: 'https://developers.google.com/machine-learning/crash-course',
  },
  {
    title: 'Advanced Machine Learning on Vertex AI', provider: 'Google Cloud', level: 'Advanced',
    duration: '20 hours', durationHours: 20, language: ['English'],
    link: 'https://www.cloudskillsboost.google/paths/17',
    accreditation: 'Google Cloud Skill Badge',
    description: 'Master advanced ML techniques using Vertex AI and TensorFlow. Build, train, and deploy production-grade ML models with AutoML and custom training.',
    category: 'Core ML', tags: ['Advanced', 'TensorFlow', 'Vertex AI', 'AutoML'],
    isFree: true, logo: LOGOS.googleCloud, sourceUrl: 'https://cloudskillsboost.google',
  },
  {
    title: 'MLOps Fundamentals', provider: 'Google Cloud', level: 'Advanced',
    duration: '12 hours', durationHours: 12, language: ['English'],
    link: 'https://www.cloudskillsboost.google/course_templates/231',
    accreditation: 'Google Cloud Skill Badge',
    description: 'Learn the core principles of MLOps for production-ready AI. Covers ML pipelines, model monitoring, data versioning, and continuous training with Vertex AI Pipelines.',
    category: 'MLOps', tags: ['MLOps', 'CI/CD', 'Production', 'Vertex AI'],
    isFree: true, logo: LOGOS.googleCloud, sourceUrl: 'https://cloudskillsboost.google',
  },
  // ── IBM ───────────────────────────────────────────────────────────────────
  {
    title: 'AI for Everyone: Master the Basics', provider: 'IBM', level: 'Foundational',
    duration: '5 hours', durationHours: 5, language: ['English'],
    link: 'https://www.edx.org/learn/artificial-intelligence/ibm-ai-for-everyone-master-the-basics',
    accreditation: 'IBM Certificate',
    description: 'Learn what AI is and how it is being used in the world today. Explore IBM\'s approach to ethical AI and understand AI\'s transformative role across industries.',
    category: 'Foundational Topics', tags: ['Beginner', 'IBM', 'AI Basics'],
    isFree: true, isPaidCertificate: true, logo: LOGOS.ibm, sourceUrl: 'https://skillsbuild.org',
  },
  {
    title: 'Introduction to IBM Watson', provider: 'IBM', level: 'Foundational',
    duration: '4 hours', durationHours: 4, language: ['English'],
    link: 'https://www.coursera.org/learn/watson-ai',
    accreditation: 'IBM Professional Certificate',
    description: 'Learn about IBM Watson and how it can be used to build AI applications. Explore Watson\'s NLP, vision, and conversation capabilities.',
    category: 'Cloud AI', tags: ['Watson', 'IBM', 'Cloud AI'],
    isFree: true, isPaidCertificate: true, logo: LOGOS.ibm, sourceUrl: 'https://skillsbuild.org',
  },
  {
    title: 'Machine Learning with Python', provider: 'IBM', level: 'Intermediate',
    duration: '20 hours', durationHours: 20, language: ['English'],
    link: 'https://www.coursera.org/learn/machine-learning-with-python',
    accreditation: 'IBM Digital Badge',
    description: 'Learn how to use Python for machine learning. Covers regression, classification, clustering, and recommendation systems using Scikit-learn.',
    category: 'Core ML', tags: ['Python', 'ML', 'IBM', 'Scikit-learn'],
    isFree: true, isPaidCertificate: true, logo: LOGOS.ibm, sourceUrl: 'https://skillsbuild.org',
  },
  {
    title: 'AI Engineering Professional Certificate', provider: 'IBM', level: 'Advanced',
    duration: '6 months', durationHours: 120, language: ['English'],
    link: 'https://www.coursera.org/professional-certificates/ai-engineer',
    accreditation: 'IBM Professional Certificate',
    description: 'Master deep learning, computer vision, and NLP to become an AI engineer. Build and deploy AI applications in the cloud using IBM Watson and PyTorch.',
    category: 'AI Engineering', tags: ['Professional', 'Deep Learning', 'NLP', 'Computer Vision'],
    isFree: false, isPaidCertificate: true, price: '$49/month', logo: LOGOS.ibm, sourceUrl: 'https://skillsbuild.org',
  },
  // ── DeepLearning.AI ────────────────────────────────────────────────────────
  {
    title: 'Machine Learning Specialization', provider: 'DeepLearning.AI', level: 'Foundational',
    duration: '3 months', durationHours: 60, language: ['English'],
    link: 'https://www.coursera.org/specializations/machine-learning-introduction',
    accreditation: 'DeepLearning.AI / Stanford',
    description: 'Andrew Ng\'s updated introduction to machine learning. Learn supervised learning, unsupervised learning, and modern ML best practices with Python and TensorFlow.',
    category: 'Core ML', tags: ['Andrew Ng', 'ML', 'Python', 'TensorFlow'],
    isFree: true, isPaidCertificate: true, trending: true, logo: LOGOS.deeplearningai, sourceUrl: 'https://www.deeplearning.ai',
  },
  {
    title: 'Deep Learning Specialization', provider: 'DeepLearning.AI', level: 'Intermediate',
    duration: '5 months', durationHours: 100, language: ['English'],
    link: 'https://www.coursera.org/specializations/deep-learning',
    accreditation: 'DeepLearning.AI Certificate',
    description: 'Master the foundations of deep learning and build neural networks. Covers CNN, RNN, LSTM, sequence models, and practical hyperparameter tuning.',
    category: 'Deep Learning', tags: ['Neural Networks', 'CNN', 'RNN', 'TensorFlow'],
    isFree: true, isPaidCertificate: true, trending: true, logo: LOGOS.deeplearningai, sourceUrl: 'https://www.deeplearning.ai',
  },
  {
    title: 'Generative AI for Everyone', provider: 'DeepLearning.AI', level: 'Foundational',
    duration: '6 hours', durationHours: 6, language: ['English'],
    link: 'https://www.deeplearning.ai/courses/generative-ai-for-everyone/',
    accreditation: 'DeepLearning.AI',
    description: 'Learn how generative AI works and how to use it in your work. Explore practical applications of LLMs and responsible AI practices for business.',
    category: 'Generative AI', tags: ['GenAI', 'Andrew Ng', 'LLM', 'Business AI'],
    isFree: true, trending: true, logo: LOGOS.deeplearningai, sourceUrl: 'https://www.deeplearning.ai',
  },
  {
    title: 'ChatGPT Prompt Engineering for Developers', provider: 'DeepLearning.AI', level: 'Foundational',
    duration: '1 hour', durationHours: 1, language: ['English'],
    link: 'https://www.deeplearning.ai/short-courses/chatgpt-prompt-engineering-for-developers/',
    accreditation: 'DeepLearning.AI',
    description: 'Learn prompt engineering best practices for LLM application development. Build a custom chatbot, iterative prompting, summarization, inferring, and transformation.',
    category: 'Generative AI', tags: ['Prompt Engineering', 'ChatGPT', 'LLM', 'OpenAI'],
    isFree: true, trending: true, logo: LOGOS.deeplearningai, sourceUrl: 'https://www.deeplearning.ai',
  },
  {
    title: 'Natural Language Processing Specialization', provider: 'DeepLearning.AI', level: 'Advanced',
    duration: '4 months', durationHours: 80, language: ['English'],
    link: 'https://www.coursera.org/specializations/natural-language-processing',
    accreditation: 'DeepLearning.AI Certificate',
    description: 'Master NLP techniques using attention models and transformers. Build logistic regression, Naive Bayes, word vectors, sentiment analysis, translation, and chatbot systems.',
    category: 'NLP', tags: ['NLP', 'Transformers', 'Attention', 'Python'],
    isFree: true, isPaidCertificate: true, logo: LOGOS.deeplearningai, sourceUrl: 'https://www.deeplearning.ai',
  },
  {
    title: 'LangChain for LLM Application Development', provider: 'DeepLearning.AI', level: 'Intermediate',
    duration: '1 hour', durationHours: 1, language: ['English'],
    link: 'https://www.deeplearning.ai/short-courses/langchain-for-llm-application-development/',
    accreditation: 'DeepLearning.AI',
    description: 'Use LangChain to build powerful LLM-powered applications. Covers memory, chains, agents, and building production-ready LLM apps.',
    category: 'Generative AI', tags: ['LangChain', 'LLM', 'AI Agents', 'Python'],
    isFree: true, trending: true, logo: LOGOS.deeplearningai, sourceUrl: 'https://www.deeplearning.ai',
  },
  {
    title: 'MLOps Specialization', provider: 'DeepLearning.AI', level: 'Advanced',
    duration: '4 months', durationHours: 100, language: ['English'],
    link: 'https://www.deeplearning.ai/courses/machine-learning-engineering-for-production-mlops/',
    accreditation: 'DeepLearning.AI Certificate',
    description: 'Become a Machine Learning Engineer. Design end-to-end ML systems, address concept drift, and build CI/CD pipelines for ML with TFX.',
    category: 'MLOps', tags: ['MLOps', 'Production', 'CI/CD', 'TFX'],
    isFree: true, isPaidCertificate: true, logo: LOGOS.deeplearningai, sourceUrl: 'https://www.deeplearning.ai',
  },
  // ── Microsoft ──────────────────────────────────────────────────────────────
  {
    title: 'Microsoft Azure AI Fundamentals (AI-900)', provider: 'Microsoft', level: 'Foundational',
    duration: '10 hours', durationHours: 10, language: ['English'],
    link: 'https://learn.microsoft.com/en-us/training/paths/get-started-with-artificial-intelligence-on-azure/',
    accreditation: 'Microsoft Certified: Azure AI Fundamentals',
    description: 'Learn the fundamental concepts of AI and how to use Azure AI services. Covers ML fundamentals, computer vision, NLP, and conversational AI on Azure.',
    category: 'Cloud AI', tags: ['Azure', 'AI-900', 'Cloud', 'Microsoft'],
    isFree: true, trending: true, logo: LOGOS.microsoft, sourceUrl: 'https://learn.microsoft.com',
  },
  {
    title: 'Azure AI Engineer Associate (AI-102)', provider: 'Microsoft', level: 'Intermediate',
    duration: '40 hours', durationHours: 40, language: ['English'],
    link: 'https://learn.microsoft.com/en-us/training/paths/build-azure-ai-solution/',
    accreditation: 'Microsoft Certified: Azure AI Engineer Associate',
    description: 'Build, manage, and deploy AI solutions using Azure Cognitive Services, Azure Bot Service, and Azure Applied AI. Learn design patterns for enterprise AI.',
    category: 'AI Engineering', tags: ['Azure', 'AI-102', 'Cognitive Services', 'Microsoft'],
    isFree: true, isPaidCertificate: true, logo: LOGOS.microsoft, sourceUrl: 'https://learn.microsoft.com',
  },
  {
    title: 'Azure Data Scientist Associate (DP-100)', provider: 'Microsoft', level: 'Advanced',
    duration: '50 hours', durationHours: 50, language: ['English'],
    link: 'https://learn.microsoft.com/en-us/training/paths/build-train-deploy-ml-models-azure-machine-learning/',
    accreditation: 'Microsoft Certified: Azure Data Scientist Associate',
    description: 'Master the data science lifecycle on Azure. Design and prepare data, train and evaluate ML models, deploy and monitor production solutions using Azure ML.',
    category: 'Data Science', tags: ['Azure', 'DP-100', 'Data Science', 'MLOps'],
    isFree: true, isPaidCertificate: true, logo: LOGOS.microsoft, sourceUrl: 'https://learn.microsoft.com',
  },
  // ── AWS ────────────────────────────────────────────────────────────────────
  {
    title: 'ML Pipeline on AWS', provider: 'AWS', level: 'Intermediate',
    duration: '8 hours', durationHours: 8, language: ['English'],
    link: 'https://skillbuilder.aws/learn/course/external/view/elearning/1608/ml-pipeline-on-aws',
    accreditation: 'AWS Digital Badge',
    description: 'Learn to build, train, and deploy machine learning models using Amazon SageMaker. Covers the complete ML pipeline from data prep to production deployment.',
    category: 'MLOps', tags: ['SageMaker', 'MLOps', 'AWS', 'Pipeline'],
    isFree: true, logo: LOGOS.aws, sourceUrl: 'https://skillbuilder.aws',
  },
  {
    title: 'Generative AI with Large Language Models', provider: 'AWS', level: 'Intermediate',
    duration: '16 hours', durationHours: 16, language: ['English'],
    link: 'https://www.coursera.org/learn/generative-ai-with-llms',
    accreditation: 'AWS & DeepLearning.AI Certificate',
    description: 'Learn generative AI fundamentals, transformer architecture, fine-tuning with RLHF, and deployment strategies for LLMs in production on AWS.',
    category: 'Generative AI', tags: ['LLM', 'GenAI', 'AWS', 'Fine-tuning', 'RLHF'],
    isFree: true, isPaidCertificate: true, trending: true, logo: LOGOS.aws, sourceUrl: 'https://skillbuilder.aws',
  },
  // ── Harvard ────────────────────────────────────────────────────────────────
  {
    title: 'CS50\'s Introduction to Artificial Intelligence with Python', provider: 'Harvard University', level: 'Intermediate',
    duration: '7 weeks', durationHours: 70, language: ['English'],
    link: 'https://cs50.harvard.edu/ai/',
    accreditation: 'Harvard Certificate (via edX)',
    description: 'Explore the concepts and algorithms at the foundation of modern AI: graph search, adversarial search, knowledge representation, machine learning, neural networks, and NLP.',
    category: 'Core ML', tags: ['Python', 'AI', 'Algorithms', 'Harvard', 'CS50'],
    isFree: true, isPaidCertificate: true, trending: true, logo: LOGOS.harvard, sourceUrl: 'https://pll.harvard.edu',
  },
  {
    title: 'Data Science: Machine Learning', provider: 'Harvard University', level: 'Intermediate',
    duration: '8 weeks', durationHours: 40, language: ['English'],
    link: 'https://pll.harvard.edu/course/data-science-machine-learning',
    accreditation: 'Harvard Certificate (via edX)',
    description: 'Build a movie recommendation system and learn the science behind one of the most popular data science techniques. Covers cross-validation, regularization, and random forests.',
    category: 'Core ML', tags: ['Machine Learning', 'R', 'Data Science', 'Harvard'],
    isFree: true, isPaidCertificate: true, logo: LOGOS.harvard, sourceUrl: 'https://pll.harvard.edu',
  },
  // ── Kaggle ─────────────────────────────────────────────────────────────────
  {
    title: 'Intro to Machine Learning', provider: 'Kaggle', level: 'Foundational',
    duration: '3 hours', durationHours: 3, language: ['English'],
    link: 'https://www.kaggle.com/learn/intro-to-machine-learning',
    accreditation: 'Kaggle Certificate of Completion',
    description: 'Learn the core ideas in machine learning and build your first models. Covers decision trees, model validation, underfitting/overfitting, and random forests.',
    category: 'Core ML', tags: ['Machine Learning', 'Python', 'Scikit-learn', 'Kaggle'],
    isFree: true, logo: LOGOS.kaggle, sourceUrl: 'https://www.kaggle.com/learn',
  },
  {
    title: 'Intro to AI Ethics', provider: 'Kaggle', level: 'Foundational',
    duration: '4 hours', durationHours: 4, language: ['English'],
    link: 'https://www.kaggle.com/learn/intro-to-ai-ethics',
    accreditation: 'Kaggle Certificate of Completion',
    description: 'Explore practical tools to guide responsible design and deployment of AI systems. Covers human-centered design, fairness, model cards, and bias detection.',
    category: 'AI Ethics', tags: ['AI Ethics', 'Fairness', 'Responsible AI', 'Kaggle'],
    isFree: true, logo: LOGOS.kaggle, sourceUrl: 'https://www.kaggle.com/learn',
  },
  {
    title: 'Natural Language Processing', provider: 'Kaggle', level: 'Intermediate',
    duration: '3 hours', durationHours: 3, language: ['English'],
    link: 'https://www.kaggle.com/learn/natural-language-processing',
    accreditation: 'Kaggle Certificate of Completion',
    description: 'Learn text representation and classification using machine learning. Covers tokenization, word embeddings, linear classifiers, and text processing with spaCy.',
    category: 'NLP', tags: ['NLP', 'Text Classification', 'spaCy', 'Python', 'Kaggle'],
    isFree: true, logo: LOGOS.kaggle, sourceUrl: 'https://www.kaggle.com/learn',
  },
  {
    title: 'Intro to Deep Learning', provider: 'Kaggle', level: 'Intermediate',
    duration: '6 hours', durationHours: 6, language: ['English'],
    link: 'https://www.kaggle.com/learn/deep-learning',
    accreditation: 'Kaggle Certificate of Completion',
    description: 'Use TensorFlow and Keras to build and train deep learning models for computer vision. Covers CNNs, transfer learning, and data augmentation.',
    category: 'Deep Learning', tags: ['Deep Learning', 'TensorFlow', 'CNN', 'Kaggle'],
    isFree: true, logo: LOGOS.kaggle, sourceUrl: 'https://www.kaggle.com/learn',
  },
  {
    title: 'Computer Vision', provider: 'Kaggle', level: 'Intermediate',
    duration: '5 hours', durationHours: 5, language: ['English'],
    link: 'https://www.kaggle.com/learn/computer-vision',
    accreditation: 'Kaggle Certificate of Completion',
    description: 'Build convolutional neural networks with TensorFlow and Keras. Learn feature detection, custom convnets, transfer learning, and data augmentation.',
    category: 'Computer Vision', tags: ['Computer Vision', 'CNN', 'TensorFlow', 'Kaggle'],
    isFree: true, logo: LOGOS.kaggle, sourceUrl: 'https://www.kaggle.com/learn',
  },
  // ── Hugging Face ────────────────────────────────────────────────────────────
  {
    title: 'Hugging Face NLP Course', provider: 'Hugging Face', level: 'Intermediate',
    duration: '35 hours', durationHours: 35, language: ['English'],
    link: 'https://huggingface.co/learn/nlp-course',
    accreditation: 'Hugging Face Course Completion',
    description: 'Learn to use the Hugging Face ecosystem — Transformers, Tokenizers, Datasets, and more — to tackle real NLP tasks with pretrained models and fine-tuning.',
    category: 'NLP', tags: ['Hugging Face', 'NLP', 'Transformers', 'BERT', 'PyTorch'],
    isFree: true, trending: true, logo: LOGOS.huggingface, sourceUrl: 'https://huggingface.co/learn',
  },
  {
    title: 'Deep Reinforcement Learning Course', provider: 'Hugging Face', level: 'Intermediate',
    duration: '30 hours', durationHours: 30, language: ['English'],
    link: 'https://huggingface.co/learn/deep-rl-course',
    accreditation: 'Hugging Face Course Completion',
    description: 'Learn deep reinforcement learning from basics to PPO, SAC, and RLHF. Train agents and share them on the Hugging Face Hub.',
    category: 'Core ML', tags: ['Reinforcement Learning', 'Deep RL', 'PyTorch', 'Hugging Face'],
    isFree: true, logo: LOGOS.huggingface, sourceUrl: 'https://huggingface.co/learn',
  },
  {
    title: 'Diffusion Models Course', provider: 'Hugging Face', level: 'Intermediate',
    duration: '10 hours', durationHours: 10, language: ['English'],
    link: 'https://huggingface.co/learn/diffusion-course',
    accreditation: 'Hugging Face Course Completion',
    description: 'Explore generative AI with diffusion models. Train diffusion models from scratch and use the diffusers library for image generation.',
    category: 'Computer Vision', tags: ['Diffusion', 'Stable Diffusion', 'GenAI', 'PyTorch'],
    isFree: true, trending: true, logo: LOGOS.huggingface, sourceUrl: 'https://huggingface.co/learn',
  },
  // ── NVIDIA ──────────────────────────────────────────────────────────────────
  {
    title: 'Fundamentals of Deep Learning', provider: 'NVIDIA', level: 'Foundational',
    duration: '8 hours', durationHours: 8, language: ['English'],
    link: 'https://learn.nvidia.com/en-us/training/self-paced-courses',
    accreditation: 'NVIDIA DLI Certificate',
    description: 'Train neural networks for image classification, object detection, and sequence modeling with PyTorch. Gain hands-on experience on NVIDIA GPUs.',
    category: 'Deep Learning', tags: ['NVIDIA', 'Deep Learning', 'PyTorch', 'GPU'],
    isFree: false, isPaidCertificate: true, price: '$30', logo: LOGOS.nvidia, sourceUrl: 'https://www.nvidia.com/en-us/training/',
  },
  {
    title: 'Building Transformer-Based NLP Applications', provider: 'NVIDIA', level: 'Advanced',
    duration: '8 hours', durationHours: 8, language: ['English'],
    link: 'https://learn.nvidia.com/en-us/training/self-paced-courses',
    accreditation: 'NVIDIA DLI Certificate',
    description: 'Build and fine-tune BERT-based NLP applications for text classification and NER using NVIDIA NeMo framework and GPU-accelerated training.',
    category: 'NLP', tags: ['NVIDIA', 'BERT', 'Transformers', 'NLP', 'Fine-tuning'],
    isFree: false, isPaidCertificate: true, price: '$30', logo: LOGOS.nvidia, sourceUrl: 'https://www.nvidia.com/en-us/training/',
  },
];

// ─── Migration Runner ─────────────────────────────────────────────────────────

async function main(): Promise<void> {
  logger.info('Starting data migration...');
  logger.info(`Migrating ${STATIC_CERTIFICATIONS.length} certifications`);

  try {
    await connectDatabase();

    let inserted = 0;
    let updated = 0;
    let errors = 0;

    for (const cert of STATIC_CERTIFICATIONS) {
      if (!cert.link) {
        errors++;
        continue;
      }

      try {
        const result = await Certification.findOneAndUpdate(
          { link: cert.link },
          {
            $set: {
              title: cert.title,
              provider: cert.provider,
              level: cert.level,
              duration: cert.duration,
              durationHours: cert.durationHours,
              language: cert.language,
              link: cert.link,
              accreditation: cert.accreditation,
              description: cert.description,
              category: cert.category,
              tags: cert.tags,
              isFree: cert.isFree,
              isPaidCertificate: cert.isPaidCertificate ?? false,
              price: cert.price,
              logo: cert.logo,
              trending: cert.trending ?? false,
              featured: cert.featured ?? false,
              isActive: true,
              lastVerified: now,
              sourceUrl: cert.sourceUrl,
            },
            $setOnInsert: {
              clickCount: 0,
              enrollCount: 0,
              scrapedAt: now,
            },
          },
          {
            upsert: true,
            new: true,
            runValidators: true,
            setDefaultsOnInsert: true,
          }
        );

        if (result) {
          const wasNew = Math.abs(result.scrapedAt.getTime() - now.getTime()) < 5000;
          if (wasNew) inserted++;
          else updated++;
        }
      } catch (err) {
        const e = err as Error;
        logger.warn(`Failed to migrate: ${cert.title}`, { error: e.message });
        errors++;
      }
    }

    logger.info('Migration complete', {
      total: STATIC_CERTIFICATIONS.length,
      inserted,
      updated,
      errors,
    });

    // Print database count
    const totalCount = await Certification.countDocuments();
    logger.info(`Total certifications in database: ${totalCount}`);

    await disconnectDatabase();
    process.exit(0);
  } catch (err) {
    const e = err as Error;
    logger.error('Migration failed', { error: e.message, stack: e.stack });
    try { await disconnectDatabase(); } catch { /* ignore */ }
    process.exit(1);
  }
}

main();
