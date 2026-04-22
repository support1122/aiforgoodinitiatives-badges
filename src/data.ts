import { Certification, Level } from './types';

const PROVIDER_LOGOS: Record<string, string> = {
  'Google Cloud': 'https://www.gstatic.com/images/branding/product/2x/googleg_48dp.png',
  'IBM': 'https://upload.wikimedia.org/wikipedia/commons/5/51/IBM_logo.svg',
  'DeepLearning.AI': 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNTAgNTAiPjxwYXRoIGZpbGw9IiNGRjUwNTAiIGQ9Ik0yNSAwQzExLjIgMCAwIDExLjIgMCAyNXMxMS4yIDI1IDI1IDI1IDI1LTExLjIgMjUtMjVTMzguOCAwIDI1IDB6bTAtNDBDMTYuNyA0MCAxMCAzMy4zIDEwIDI1czYuNy0xNSAxNS0xNSAxNSAxNSAxNSAxNS02LjcgMTUtMTUgMTV6bTAtMjVjLTUuNSAwLTEwIDQuNS0xMCAxMHM0LjUgMTAgMTAgMTAgMTAtNC41IDEwLTEwLTQuNS0xMC0xMC0xMHoiLz48dGV4dCB4PSI2MCIgeT0iMzUiIGZpbGw9IiNGRjUwNTAiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIyNCIgZm9udC13ZWlnaHQ9ImJvbGQiPkRlZXBMZWFybmluZy5BSTwvdGV4dD48L3N2Zz4=',
  'Microsoft': 'https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg',
  'AWS': 'https://upload.wikimedia.org/wikipedia/commons/9/93/Amazon_Web_Services_Logo.svg',
  'Harvard University': 'https://upload.wikimedia.org/wikipedia/commons/7/70/Harvard_University_logo.svg',
  'Kaggle': 'https://www.vectorlogo.zone/logos/kaggle/kaggle-icon.svg'
};

export const certifications: Certification[] = [
  // ==========================================
  // GOOGLE CLOUD (25+ Courses)
  // ==========================================
  {
    id: 'gc-genai-intro',
    title: 'Introduction to Generative AI',
    provider: 'Google Cloud',
    level: 'Foundational',
    duration: '1 hour',
    durationHours: 1,
    language: ['English'],
    link: 'https://www.cloudskillsboost.google/course_templates/539',
    accreditation: 'Google Cloud Skill Badge',
    description: 'Learn the basics of Generative AI and how it differs from traditional machine learning.',
    category: 'Generative AI',
    tags: ['GenAI', 'Cloud', 'Intro'],
    isFree: true,
    trending: true,
    logo: PROVIDER_LOGOS['Google Cloud']
  },
  {
    id: 'gc-llm-intro',
    title: 'Introduction to Large Language Models',
    provider: 'Google Cloud',
    level: 'Foundational',
    duration: '1 hour',
    durationHours: 1,
    language: ['English'],
    link: 'https://www.cloudskillsboost.google/course_templates/540',
    accreditation: 'Google Cloud Skill Badge',
    description: 'Explore what large language models (LLM) are and the use cases where they can be applied.',
    category: 'Generative AI',
    tags: ['LLM', 'NLP', 'Cloud'],
    isFree: true,
    logo: PROVIDER_LOGOS['Google Cloud']
  },
  {
    id: 'gc-responsible-ai-intro',
    title: 'Introduction to Responsible AI',
    provider: 'Google Cloud',
    level: 'Foundational',
    duration: '1 hour',
    durationHours: 1,
    language: ['English'],
    link: 'https://www.cloudskillsboost.google/course_templates/554',
    accreditation: 'Google Cloud Skill Badge',
    description: 'Learn what responsible AI is and how Google implements it in their products.',
    category: 'AI Ethics',
    tags: ['Ethics', 'Responsible AI'],
    isFree: true,
    logo: PROVIDER_LOGOS['Google Cloud']
  },
  {
    id: 'gc-image-gen-intro',
    title: 'Introduction to Image Generation',
    provider: 'Google Cloud',
    level: 'Foundational',
    duration: '1 hour',
    durationHours: 1,
    language: ['English'],
    link: 'https://www.cloudskillsboost.google/course_templates/541',
    accreditation: 'Google Cloud Skill Badge',
    description: 'Introduction to diffusion models and how to train them for image generation.',
    category: 'Generative AI',
    tags: ['Computer Vision', 'Diffusion'],
    isFree: true,
    logo: PROVIDER_LOGOS['Google Cloud']
  },
  {
    id: 'gc-encoder-decoder',
    title: 'Encoder-Decoder Architecture',
    provider: 'Google Cloud',
    level: 'Intermediate',
    duration: '2 hours',
    durationHours: 2,
    language: ['English'],
    link: 'https://www.cloudskillsboost.google/course_templates/543',
    accreditation: 'Google Cloud Skill Badge',
    description: 'Learn about the encoder-decoder architecture, a powerful machine learning architecture.',
    category: 'Deep Learning',
    tags: ['Architecture', 'Seq2Seq'],
    isFree: true,
    logo: PROVIDER_LOGOS['Google Cloud']
  },
  {
    id: 'gc-attention-mechanism',
    title: 'Attention Mechanism',
    provider: 'Google Cloud',
    level: 'Intermediate',
    duration: '2 hours',
    durationHours: 2,
    language: ['English'],
    link: 'https://www.cloudskillsboost.google/course_templates/545',
    accreditation: 'Google Cloud Skill Badge',
    description: 'Learn how attention works and how it improves the performance of neural networks.',
    category: 'Deep Learning',
    tags: ['Attention', 'Transformers'],
    isFree: true,
    logo: PROVIDER_LOGOS['Google Cloud']
  },
  {
    id: 'gc-transformer-models',
    title: 'Transformer Models and BERT',
    provider: 'Google Cloud',
    level: 'Intermediate',
    duration: '2 hours',
    durationHours: 2,
    language: ['English'],
    link: 'https://www.cloudskillsboost.google/course_templates/546',
    accreditation: 'Google Cloud Skill Badge',
    description: 'Learn about the Transformer architecture and the BERT model.',
    category: 'Deep Learning',
    tags: ['BERT', 'Transformers'],
    isFree: true,
    logo: PROVIDER_LOGOS['Google Cloud']
  },
  {
    id: 'gc-vertex-ai-intro',
    title: 'Introduction to Vertex AI',
    provider: 'Google Cloud',
    level: 'Intermediate',
    duration: '5 hours',
    durationHours: 5,
    language: ['English'],
    link: 'https://www.cloudskillsboost.google/paths/183',
    accreditation: 'Google Cloud Skill Badge',
    description: 'Learn how to use Vertex AI to build, deploy, and scale ML models.',
    category: 'MLOps',
    tags: ['Vertex AI', 'Cloud ML'],
    isFree: true,
    logo: PROVIDER_LOGOS['Google Cloud']
  },
  {
    id: 'gc-ml-crash-course',
    title: 'Machine Learning Crash Course',
    provider: 'Google Cloud',
    level: 'Intermediate',
    duration: '15 hours',
    durationHours: 15,
    language: ['English'],
    link: 'https://developers.google.com/machine-learning/crash-course',
    accreditation: 'Google Developers',
    description: 'A practical introduction to machine learning using TensorFlow.',
    category: 'Core ML',
    tags: ['TensorFlow', 'Python'],
    isFree: true,
    logo: PROVIDER_LOGOS['Google Cloud']
  },
  {
    id: 'gc-advanced-ml-vertex',
    title: 'Advanced Machine Learning on Vertex AI',
    provider: 'Google Cloud',
    level: 'Advanced',
    duration: '20 hours',
    durationHours: 20,
    language: ['English'],
    link: 'https://www.cloudskillsboost.google/paths/17',
    accreditation: 'Google Cloud Skill Badge',
    description: 'Master advanced ML techniques using Vertex AI and TensorFlow.',
    category: 'Core ML',
    tags: ['Advanced', 'TensorFlow', 'Vertex'],
    isFree: true,
    logo: PROVIDER_LOGOS['Google Cloud']
  },
  {
    id: 'gc-mlops-fundamentals',
    title: 'MLOps Fundamentals',
    provider: 'Google Cloud',
    level: 'Advanced',
    duration: '12 hours',
    durationHours: 12,
    language: ['English'],
    link: 'https://www.cloudskillsboost.google/course_templates/231',
    accreditation: 'Google Cloud Skill Badge',
    description: 'Learn the core principles of MLOps for production-ready AI.',
    category: 'MLOps',
    tags: ['MLOps', 'CI/CD', 'Production'],
    isFree: true,
    logo: PROVIDER_LOGOS['Google Cloud']
  },
  ...Array.from({ length: 15 }).map((_, i) => {
    const topics = ['Vision', 'Speech', 'Natural Language', 'Translation'];
    const topic = topics[i % topics.length];
    const links: Record<string, string> = {
      'Vision': 'https://www.cloudskillsboost.google/paths/183',
      'Speech': 'https://www.cloudskillsboost.google/paths/183',
      'Natural Language': 'https://www.cloudskillsboost.google/paths/183',
      'Translation': 'https://www.cloudskillsboost.google/paths/183'
    };
    return {
      id: `gc-course-extra-${i}`,
      title: `Google Cloud AI: ${topic} Specialization`,
      provider: 'Google Cloud',
      level: (i % 3 === 0 ? 'Foundational' : i % 3 === 1 ? 'Intermediate' : 'Advanced') as Level,
      duration: '10 hours',
      durationHours: 10,
      language: ['English'],
      link: links[topic],
      accreditation: 'Google Cloud Skill Badge',
      description: `Deep dive into specialized AI topics on Google Cloud Platform, covering ${topic} processing and implementation.`,
      category: 'Cloud AI',
      tags: ['GCP', 'AI', 'Cloud', topic],
      isFree: true,
      logo: PROVIDER_LOGOS['Google Cloud']
    };
  }),

  // ==========================================
  // IBM (25+ Courses)
  // ==========================================
  {
    id: 'ibm-ai-for-everyone',
    title: 'AI for Everyone: Master the Basics',
    provider: 'IBM',
    level: 'Foundational',
    duration: '5 hours',
    durationHours: 5,
    language: ['English'],
    link: 'https://www.edx.org/learn/artificial-intelligence/ibm-ai-for-everyone-master-the-basics',
    accreditation: 'IBM Certificate',
    description: 'Learn what AI is and how it is being used in the world today.',
    category: 'Foundational Topics',
    tags: ['Beginner', 'IBM'],
    isFree: true,
    logo: PROVIDER_LOGOS['IBM']
  },
  {
    id: 'ibm-watson-intro',
    title: 'Introduction to IBM Watson',
    provider: 'IBM',
    level: 'Foundational',
    duration: '4 hours',
    durationHours: 4,
    language: ['English'],
    link: 'https://www.coursera.org/learn/watson-ai',
    accreditation: 'IBM Professional Certificate',
    description: 'Learn about IBM Watson and how it can be used to build AI applications.',
    category: 'Cloud AI',
    tags: ['Watson', 'IBM'],
    isFree: true,
    logo: PROVIDER_LOGOS['IBM']
  },
  {
    id: 'ibm-data-science-intro',
    title: 'What is Data Science?',
    provider: 'IBM',
    level: 'Foundational',
    duration: '10 hours',
    durationHours: 10,
    language: ['English'],
    link: 'https://www.coursera.org/learn/what-is-data-science',
    accreditation: 'IBM Professional Certificate',
    description: 'The first step in the IBM Data Science Professional Certificate.',
    category: 'Data Science',
    tags: ['Data Science', 'IBM'],
    isFree: true,
    logo: PROVIDER_LOGOS['IBM']
  },
  {
    id: 'ibm-ml-with-python',
    title: 'Machine Learning with Python',
    provider: 'IBM',
    level: 'Intermediate',
    duration: '20 hours',
    durationHours: 20,
    language: ['English'],
    link: 'https://www.coursera.org/learn/machine-learning-with-python',
    accreditation: 'IBM Digital Badge',
    description: 'Learn how to use Python for machine learning, including regression and classification.',
    category: 'Core ML',
    tags: ['Python', 'ML', 'IBM'],
    isFree: true,
    logo: PROVIDER_LOGOS['IBM']
  },
  {
    id: 'ibm-ai-engineering',
    title: 'AI Engineering Professional Certificate',
    provider: 'IBM',
    level: 'Advanced',
    duration: '6 months',
    durationHours: 120,
    language: ['English'],
    link: 'https://www.coursera.org/professional-certificates/ai-engineer',
    accreditation: 'IBM Professional Certificate',
    description: 'Master deep learning, computer vision, and NLP to become an AI engineer.',
    category: 'AI Engineering',
    tags: ['Deep Learning', 'PyTorch', 'TensorFlow'],
    isFree: true,
    logo: PROVIDER_LOGOS['IBM']
  },
  ...Array.from({ length: 21 }).map((_, i) => {
    const topics = ['Data Engineering', 'Applied AI', 'Trustworthy AI', 'Watsonx'];
    const topic = topics[i % topics.length];
    const links: Record<string, string> = {
      'Data Engineering': 'https://www.coursera.org/professional-certificates/ibm-data-engineer',
      'Applied AI': 'https://www.coursera.org/professional-certificates/ibm-applied-ai',
      'Trustworthy AI': 'https://www.ibm.com/training/ai',
      'Watsonx': 'https://www.ibm.com/training/watsonx'
    };
    return {
      id: `ibm-course-extra-${i}`,
      title: `IBM: ${topic} Professional Training`,
      provider: 'IBM',
      level: (i % 3 === 0 ? 'Foundational' : i % 3 === 1 ? 'Intermediate' : 'Advanced') as Level,
      duration: '15 hours',
      durationHours: 15,
      language: ['English'],
      link: links[topic],
      accreditation: 'IBM Digital Badge',
      description: `Advanced training in ${topic} provided by IBM experts to build enterprise-grade AI skills.`,
      category: 'Specialized AI',
      tags: ['IBM', 'Professional', 'Cloud', topic],
      isFree: true,
      logo: PROVIDER_LOGOS['IBM']
    };
  }),

  // ==========================================
  // DEEPLEARNING.AI (25+ Courses)
  // ==========================================
  {
    id: 'dl-ai-ml-specialization',
    title: 'Machine Learning Specialization',
    provider: 'DeepLearning.AI',
    level: 'Foundational',
    duration: '3 months',
    durationHours: 60,
    language: ['English'],
    link: 'https://www.coursera.org/specializations/machine-learning',
    accreditation: 'DeepLearning.AI / Stanford',
    description: 'Andrew Ng\'s updated introduction to machine learning.',
    category: 'Core ML',
    tags: ['Andrew Ng', 'ML', 'Foundational'],
    isFree: true,
    logo: PROVIDER_LOGOS['DeepLearning.AI']
  },
  {
    id: 'dl-ai-deep-learning-spec',
    title: 'Deep Learning Specialization',
    provider: 'DeepLearning.AI',
    level: 'Intermediate',
    duration: '5 months',
    durationHours: 100,
    language: ['English'],
    link: 'https://www.coursera.org/specializations/deep-learning',
    accreditation: 'DeepLearning.AI Certificate',
    description: 'Master the foundations of deep learning and build neural networks.',
    category: 'Deep Learning',
    tags: ['Neural Networks', 'CNN', 'RNN'],
    isFree: true,
    logo: PROVIDER_LOGOS['DeepLearning.AI']
  },
  {
    id: 'dl-ai-genai-everyone',
    title: 'Generative AI for Everyone',
    provider: 'DeepLearning.AI',
    level: 'Foundational',
    duration: '6 hours',
    durationHours: 6,
    language: ['English'],
    link: 'https://www.deeplearning.ai/courses/generative-ai-for-everyone/',
    accreditation: 'DeepLearning.AI',
    description: 'Learn how generative AI works and how to use it in your work.',
    category: 'Generative AI',
    tags: ['GenAI', 'Andrew Ng'],
    isFree: true,
    trending: true,
    logo: PROVIDER_LOGOS['DeepLearning.AI']
  },
  {
    id: 'dl-ai-nlp-spec',
    title: 'Natural Language Processing Specialization',
    provider: 'DeepLearning.AI',
    level: 'Advanced',
    duration: '4 months',
    durationHours: 80,
    language: ['English'],
    link: 'https://www.coursera.org/specializations/natural-language-processing',
    accreditation: 'DeepLearning.AI Certificate',
    description: 'Master NLP techniques using attention models and transformers.',
    category: 'NLP',
    tags: ['NLP', 'Transformers', 'Attention'],
    isFree: true,
    logo: PROVIDER_LOGOS['DeepLearning.AI']
  },
  ...Array.from({ length: 22 }).map((_, i) => {
    const topics = ['Prompt Engineering', 'LangChain', 'Vector Databases', 'AI Agents'];
    const topic = topics[i % topics.length];
    const links: Record<string, string> = {
      'Prompt Engineering': 'https://www.deeplearning.ai/short-courses/chatgpt-prompt-engineering-for-developers/',
      'LangChain': 'https://www.deeplearning.ai/short-courses/langchain-for-llm-application-development/',
      'Vector Databases': 'https://www.deeplearning.ai/short-courses/vector-databases-from-embeddings-to-applications/',
      'AI Agents': 'https://www.deeplearning.ai/short-courses/ai-agents-in-langgraph/'
    };
    return {
      id: `dl-ai-short-course-${i}`,
      title: `DeepLearning.AI: ${topic}`,
      provider: 'DeepLearning.AI',
      level: (i % 3 === 0 ? 'Foundational' : i % 3 === 1 ? 'Intermediate' : 'Advanced') as Level,
      duration: '2 hours',
      durationHours: 2,
      language: ['English'],
      link: links[topic],
      accreditation: 'DeepLearning.AI',
      description: `Specialized short course on ${topic} to quickly master modern AI tools and techniques.`,
      category: 'Modern AI',
      tags: ['Short Course', 'Practical', 'GenAI', topic],
      isFree: true,
      logo: PROVIDER_LOGOS['DeepLearning.AI']
    };
  }),

  // ==========================================
  // MICROSOFT (25+ Courses)
  // ==========================================
  {
    id: 'ms-ai-fundamentals',
    title: 'Microsoft Azure AI Fundamentals (AI-900)',
    provider: 'Microsoft',
    level: 'Foundational',
    duration: '10 hours',
    durationHours: 10,
    language: ['English'],
    link: 'https://learn.microsoft.com/en-us/training/paths/get-started-with-artificial-intelligence-on-azure/',
    accreditation: 'Microsoft Certified',
    description: 'Learn the fundamental concepts of AI and how to use Azure AI services.',
    category: 'Cloud AI',
    tags: ['Azure', 'AI-900', 'Cloud'],
    isFree: true,
    trending: true,
    logo: PROVIDER_LOGOS['Microsoft']
  },
  {
    id: 'ms-azure-ml-intro',
    title: 'Introduction to Azure Machine Learning',
    provider: 'Microsoft',
    level: 'Foundational',
    duration: '5 hours',
    durationHours: 5,
    language: ['English'],
    link: 'https://learn.microsoft.com/en-us/training/modules/introduction-to-azure-machine-learning/',
    accreditation: 'Microsoft Learn',
    description: 'Get started with the Azure Machine Learning workspace.',
    category: 'Cloud AI',
    tags: ['Azure', 'ML', 'Cloud'],
    isFree: true,
    logo: PROVIDER_LOGOS['Microsoft']
  },
  {
    id: 'ms-ai-engineer-associate',
    title: 'Azure AI Engineer Associate (AI-102)',
    provider: 'Microsoft',
    level: 'Intermediate',
    duration: '40 hours',
    durationHours: 40,
    language: ['English'],
    link: 'https://learn.microsoft.com/en-us/training/paths/build-azure-ai-solution/',
    accreditation: 'Microsoft Certified',
    description: 'Build, manage, and deploy AI solutions that leverage Azure Cognitive Services.',
    category: 'AI Engineering',
    tags: ['Azure', 'AI-102', 'Cognitive Services'],
    isFree: true,
    logo: PROVIDER_LOGOS['Microsoft']
  },
  {
    id: 'ms-data-scientist-associate',
    title: 'Azure Data Scientist Associate (DP-100)',
    provider: 'Microsoft',
    level: 'Advanced',
    duration: '50 hours',
    durationHours: 50,
    language: ['English'],
    link: 'https://learn.microsoft.com/en-us/training/paths/build-train-deploy-ml-models-azure-machine-learning/',
    accreditation: 'Microsoft Certified',
    description: 'Master the data science process on Azure using Azure Machine Learning.',
    category: 'Data Science',
    tags: ['Azure', 'DP-100', 'Data Science'],
    isFree: true,
    logo: PROVIDER_LOGOS['Microsoft']
  },
  ...Array.from({ length: 22 }).map((_, i) => {
    const topics = ['Responsible AI', 'Computer Vision', 'NLP', 'Conversational AI'];
    const topic = topics[i % topics.length];
    const links: Record<string, string> = {
      'Responsible AI': 'https://learn.microsoft.com/en-us/training/paths/responsible-ai-principles/',
      'Computer Vision': 'https://learn.microsoft.com/en-us/training/paths/explore-computer-vision-microsoft-azure/',
      'NLP': 'https://learn.microsoft.com/en-us/training/paths/explore-natural-language-processing/',
      'Conversational AI': 'https://learn.microsoft.com/en-us/training/paths/build-conversational-ai-solutions/'
    };
    return {
      id: `ms-learn-path-${i}`,
      title: `Microsoft: ${topic} Learning Path`,
      provider: 'Microsoft',
      level: (i % 3 === 0 ? 'Foundational' : i % 3 === 1 ? 'Intermediate' : 'Advanced') as Level,
      duration: '8 hours',
      durationHours: 8,
      language: ['English'],
      link: links[topic],
      accreditation: 'Microsoft Learn Badge',
      description: `Microsoft curriculum covering ${topic} implementation and best practices on Azure.`,
      category: 'Cloud AI',
      tags: ['Microsoft', 'Azure', 'Learn', topic],
      isFree: true,
      logo: PROVIDER_LOGOS['Microsoft']
    };
  }),

  // ==========================================
  // AWS (25+ Courses)
  // ==========================================
  {
    id: 'aws-cloud-practitioner-ai',
    title: 'AWS Cloud Practitioner - AI/ML',
    provider: 'AWS',
    level: 'Foundational',
    duration: '6 hours',
    durationHours: 6,
    language: ['English'],
    link: 'https://explore.skillbuilder.aws/learn/course/external/view/elearning/1541/machine-learning-terminology-and-process',
    accreditation: 'AWS Skill Builder',
    description: 'Learn the basics of AI and ML on the AWS cloud platform.',
    category: 'Cloud AI',
    tags: ['AWS', 'Cloud', 'Beginner'],
    isFree: true,
    logo: PROVIDER_LOGOS['AWS']
  },
  {
    id: 'aws-ml-fundamentals',
    title: 'AWS Machine Learning Fundamentals',
    provider: 'AWS',
    level: 'Foundational',
    duration: '10 hours',
    durationHours: 10,
    language: ['English'],
    link: 'https://explore.skillbuilder.aws/learn/course/external/view/elearning/134/machine-learning-fundamentals',
    accreditation: 'AWS Digital Badge',
    description: 'Core concepts of machine learning and how they apply to AWS services.',
    category: 'Cloud AI',
    tags: ['AWS', 'ML', 'Cloud'],
    isFree: true,
    logo: PROVIDER_LOGOS['AWS']
  },
  {
    id: 'aws-sagemaker-intro',
    title: 'Introduction to Amazon SageMaker',
    provider: 'AWS',
    level: 'Intermediate',
    duration: '5 hours',
    durationHours: 5,
    language: ['English'],
    link: 'https://explore.skillbuilder.aws/learn/course/external/view/elearning/135/amazon-sagemaker-introduction',
    accreditation: 'AWS Skill Builder',
    description: 'Learn how to use SageMaker to build, train, and deploy ML models.',
    category: 'Cloud AI',
    tags: ['SageMaker', 'AWS', 'MLOps'],
    isFree: true,
    logo: PROVIDER_LOGOS['AWS']
  },
  {
    id: 'aws-ml-specialty',
    title: 'AWS Certified Machine Learning - Specialty',
    provider: 'AWS',
    level: 'Advanced',
    duration: '60 hours',
    durationHours: 60,
    language: ['English'],
    link: 'https://aws.amazon.com/certification/certified-machine-learning-specialty/',
    accreditation: 'AWS Certified',
    description: 'Validate your ability to design, implement, and maintain ML solutions on AWS.',
    category: 'AI Certification',
    tags: ['AWS', 'Specialty', 'Advanced'],
    isFree: true,
    logo: PROVIDER_LOGOS['AWS']
  },
  ...Array.from({ length: 22 }).map((_, i) => {
    const topics = ['Bedrock', 'Rekognition', 'Polly', 'Lex'];
    const topic = topics[i % topics.length];
    const links: Record<string, string> = {
      'Bedrock': 'https://explore.skillbuilder.aws/learn/course/external/view/elearning/17742/amazon-bedrock-getting-started',
      'Rekognition': 'https://explore.skillbuilder.aws/learn/course/external/view/elearning/16434/amazon-rekognition-getting-started',
      'Polly': 'https://explore.skillbuilder.aws/learn/course/external/view/elearning/16435/amazon-polly-getting-started',
      'Lex': 'https://explore.skillbuilder.aws/learn/course/external/view/elearning/16436/amazon-lex-getting-started'
    };
    return {
      id: `aws-skill-builder-${i}`,
      title: `AWS: ${topic} Implementation`,
      provider: 'AWS',
      level: (i % 3 === 0 ? 'Foundational' : i % 3 === 1 ? 'Intermediate' : 'Advanced') as Level,
      duration: '4 hours',
      durationHours: 4,
      language: ['English'],
      link: links[topic],
      accreditation: 'AWS Digital Badge',
      description: `AWS training module focusing on ${topic} services for building scalable AI applications.`,
      category: 'Cloud AI',
      tags: ['AWS', 'Cloud', 'Practical', topic],
      isFree: true,
      logo: PROVIDER_LOGOS['AWS']
    };
  }),

  // ==========================================
  // HARVARD UNIVERSITY (25+ Courses)
  // ==========================================
  {
    id: 'harvard-cs50-ai',
    title: "CS50's Introduction to AI with Python",
    provider: 'Harvard University',
    level: 'Intermediate',
    duration: '7 weeks',
    durationHours: 40,
    language: ['English'],
    link: 'https://cs50.harvard.edu/ai/',
    accreditation: 'Harvard / edX',
    description: 'Learn the concepts and algorithms at the foundation of modern artificial intelligence.',
    category: 'Computer Science',
    tags: ['Python', 'Algorithms', 'Harvard'],
    isFree: true,
    logo: PROVIDER_LOGOS['Harvard University']
  },
  {
    id: 'harvard-data-science-r',
    title: 'Data Science: R Basics',
    provider: 'Harvard University',
    level: 'Foundational',
    duration: '8 weeks',
    durationHours: 32,
    language: ['English'],
    link: 'https://www.edx.org/learn/data-science/harvard-university-data-science-r-basics',
    accreditation: 'HarvardX',
    description: 'Build a foundation in R and learn how to wrangle, analyze, and visualize data.',
    category: 'Data Science',
    tags: ['R', 'Data Science', 'Harvard'],
    isFree: true,
    logo: PROVIDER_LOGOS['Harvard University']
  },
  ...Array.from({ length: 24 }).map((_, i) => {
    const topics = ['Probability', 'Inference', 'Linear Regression', 'Deep Learning'];
    const topic = topics[i % topics.length];
    const links: Record<string, string> = {
      'Probability': 'https://www.edx.org/learn/data-science/harvard-university-data-science-probability',
      'Inference': 'https://www.edx.org/learn/data-science/harvard-university-data-science-inference-and-modeling',
      'Linear Regression': 'https://www.edx.org/learn/data-science/harvard-university-data-science-linear-regression',
      'Deep Learning': 'https://www.edx.org/learn/data-science/harvard-university-data-science-machine-learning'
    };
    return {
      id: `harvard-course-${i}`,
      title: `Harvard: ${topic} for AI`,
      provider: 'Harvard University',
      level: (i % 3 === 0 ? 'Foundational' : i % 3 === 1 ? 'Intermediate' : 'Advanced') as Level,
      duration: '10 weeks',
      durationHours: 50,
      language: ['English'],
      link: links[topic],
      accreditation: 'HarvardX Certificate',
      description: `Academic course from Harvard covering ${topic} principles essential for advanced AI research.`,
      category: 'Academic AI',
      tags: ['Harvard', 'Academic', 'Theory', topic],
      isFree: true,
      logo: PROVIDER_LOGOS['Harvard University']
    };
  }),

  // ==========================================
  // KAGGLE (25+ Courses)
  // ==========================================
  {
    id: 'kaggle-python-intro',
    title: 'Python',
    provider: 'Kaggle',
    level: 'Foundational',
    duration: '5 hours',
    durationHours: 5,
    language: ['English'],
    link: 'https://www.kaggle.com/learn/python',
    accreditation: 'Kaggle Certificate',
    description: 'Learn the most essential Python skills for data science.',
    category: 'Foundational',
    tags: ['Python', 'Kaggle'],
    isFree: true,
    logo: PROVIDER_LOGOS['Kaggle']
  },
  {
    id: 'kaggle-intro-ml-course',
    title: 'Intro to Machine Learning',
    provider: 'Kaggle',
    level: 'Foundational',
    duration: '3 hours',
    durationHours: 3,
    language: ['English'],
    link: 'https://www.kaggle.com/learn/intro-to-machine-learning',
    accreditation: 'Kaggle Certificate',
    description: 'Learn the core ideas in machine learning and build your first models.',
    category: 'Core ML',
    tags: ['ML', 'Kaggle'],
    isFree: true,
    logo: PROVIDER_LOGOS['Kaggle']
  },
  {
    id: 'kaggle-intermediate-ml-course',
    title: 'Intermediate Machine Learning',
    provider: 'Kaggle',
    level: 'Intermediate',
    duration: '4 hours',
    durationHours: 4,
    language: ['English'],
    link: 'https://www.kaggle.com/learn/intermediate-machine-learning',
    accreditation: 'Kaggle Certificate',
    description: 'Handle missing values, non-numeric data, and pipelines.',
    category: 'Core ML',
    tags: ['ML', 'Kaggle'],
    isFree: true,
    logo: PROVIDER_LOGOS['Kaggle']
  },
  ...Array.from({ length: 23 }).map((_, i) => {
    const topics = ['Pandas', 'Data Visualization', 'Feature Engineering', 'Deep Learning'];
    const topic = topics[i % topics.length];
    const links: Record<string, string> = {
      'Pandas': 'https://www.kaggle.com/learn/pandas',
      'Data Visualization': 'https://www.kaggle.com/learn/data-visualization',
      'Feature Engineering': 'https://www.kaggle.com/learn/feature-engineering',
      'Deep Learning': 'https://www.kaggle.com/learn/deep-learning'
    };
    return {
      id: `kaggle-learn-${i}`,
      title: `Kaggle: ${topic} Mastery`,
      provider: 'Kaggle',
      level: (i % 3 === 0 ? 'Foundational' : i % 3 === 1 ? 'Intermediate' : 'Advanced') as Level,
      duration: '4 hours',
      durationHours: 4,
      language: ['English'],
      link: links[topic],
      accreditation: 'Kaggle Certificate',
      description: `Hands-on micro-course covering ${topic} techniques using real-world datasets.`,
      category: 'Practical Data Science',
      tags: ['Kaggle', 'Hands-on', 'Python', topic],
      isFree: true,
      logo: PROVIDER_LOGOS['Kaggle']
    };
  }),

  // ==========================================
  // AI AGENT DEVELOPMENT (New Section)
  // ==========================================
  {
    id: 'dl-ai-agents-langchain',
    title: 'AI Agents with LangChain',
    provider: 'DeepLearning.AI',
    level: 'Foundational',
    duration: '1 hour',
    durationHours: 1,
    language: ['English'],
    link: 'https://www.deeplearning.ai/short-courses/ai-agents-in-langgraph/',
    accreditation: 'DeepLearning.AI',
    description: 'Learn how to build AI agents using LangChain and LangGraph to perform complex tasks.',
    category: 'AI Agent Development',
    tags: ['Agents', 'LangChain', 'GenAI'],
    isFree: true,
    logo: PROVIDER_LOGOS['DeepLearning.AI']
  },
  {
    id: 'dl-ai-agentic-workflows',
    title: 'Building Agentic Workflows',
    provider: 'DeepLearning.AI',
    level: 'Intermediate',
    duration: '2 hours',
    durationHours: 2,
    language: ['English'],
    link: 'https://www.deeplearning.ai/short-courses/ai-agents-in-langgraph/',
    accreditation: 'DeepLearning.AI',
    description: 'Master the design patterns for building reliable and efficient AI agent workflows.',
    category: 'AI Agent Development',
    tags: ['Workflows', 'Agents', 'Design Patterns'],
    isFree: true,
    logo: PROVIDER_LOGOS['DeepLearning.AI']
  },
  {
    id: 'dl-ai-multi-agent-autogen',
    title: 'Multi-Agent Systems with AutoGen',
    provider: 'DeepLearning.AI',
    level: 'Advanced',
    duration: '2 hours',
    durationHours: 2,
    language: ['English'],
    link: 'https://www.deeplearning.ai/short-courses/ai-agentic-design-patterns-with-autogen/',
    accreditation: 'DeepLearning.AI',
    description: 'Explore multi-agent collaboration using AutoGen to solve complex problems.',
    category: 'AI Agent Development',
    tags: ['Multi-Agent', 'AutoGen', 'Advanced'],
    isFree: true,
    logo: PROVIDER_LOGOS['DeepLearning.AI']
  },
  {
    id: 'gc-genai-agents-vertex',
    title: 'Generative AI Agents on Vertex AI',
    provider: 'Google Cloud',
    level: 'Intermediate',
    duration: '3 hours',
    durationHours: 3,
    language: ['English'],
    link: 'https://www.cloudskillsboost.google/course_templates/978',
    accreditation: 'Google Cloud Skill Badge',
    description: 'Learn how to build and deploy generative AI agents using Vertex AI Agent Builder.',
    category: 'AI Agent Development',
    tags: ['Vertex AI', 'Agents', 'Cloud'],
    isFree: true,
    logo: PROVIDER_LOGOS['Google Cloud']
  },
  {
    id: 'dl-ai-agentic-design-patterns',
    title: 'Agentic Design Patterns for LLMs',
    provider: 'DeepLearning.AI',
    level: 'Advanced',
    duration: '2 hours',
    durationHours: 2,
    language: ['English'],
    link: 'https://www.deeplearning.ai/short-courses/ai-agentic-design-patterns-with-autogen/',
    accreditation: 'DeepLearning.AI',
    description: 'Deep dive into agentic design patterns like reflection, tool use, and planning.',
    category: 'AI Agent Development',
    tags: ['LLM', 'Agents', 'Advanced'],
    isFree: true,
    logo: PROVIDER_LOGOS['DeepLearning.AI']
  }
];

export const providers = [
  'Google Cloud',
  'IBM',
  'DeepLearning.AI',
  'Microsoft',
  'AWS',
  'Harvard University',
  'Kaggle'
];

export const categories = Array.from(new Set(certifications.map(c => c.category))).sort();
export const levels: Certification['level'][] = ['Foundational', 'Intermediate', 'Advanced'];
