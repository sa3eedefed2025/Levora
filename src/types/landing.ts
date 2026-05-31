export interface FeatureItem {
  id: string;
  icon: string;
  title: string;
  description: string;
  order: number;
}

export interface WorkflowStep {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  order: number;
}

export interface StatItem {
  id: string;
  label: string;
  value: string;
  trend?: string;
}

export interface ComparisonCard {
  title: string;
  standardText: string;
  ordexaText: string;
}

export interface TestimonialItem {
  id: string;
  name: string;
  company: string;
  role: string;
  avatarUrl: string;
  content: string;
}

export interface LandingWebsiteSettings {
  hero: {
    title: string;
    subtitle: string;
    ctaText: string;
    ctaUrl: string;
    secondaryText: string;
    secondaryUrl: string;
    videoUrl: string;
    imageUrl: string;
    badges: string[];
  };
  features: {
    enabled: boolean;
    items: FeatureItem[];
  };
  workflow: {
    enabled: boolean;
    title: string;
    subtitle: string;
    steps: WorkflowStep[];
  };
  statistics: {
    enabled: boolean;
    title: string;
    items: StatItem[];
  };
  offline: {
    enabled: boolean;
    title: string;
    subtitle: string;
    benefits: string[];
    comparisonCards: ComparisonCard[];
  };
  testimonials: {
    enabled: boolean;
    title: string;
    subtitle: string;
    items: TestimonialItem[];
  };
  cta: {
    title: string;
    description: string;
    buttonText: string;
    buttonUrl: string;
  };
  seo: {
    metaTitle: string;
    metaDescription: string;
    keywords: string;
    ogImage: string;
    favicon: string;
  };
  appearance: {
    primaryColor: string;
    secondaryColor: string;
    gradientStart: string;
    gradientEnd: string;
    fontFamily: string;
    borderRadius: string;
    animationsEnabled: boolean;
  };
  sectionsOrder: string[];
  sectionVisibilities: Record<string, boolean>;
}
