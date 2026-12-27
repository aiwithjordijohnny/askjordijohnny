export type PageTab = 'home' | 'studio' | 'discover' | 'boards' | 'create' | 'me';

export type ResponseLevel = 'good' | 'better' | 'best';

export interface ResponseScript {
  text: string;
  whyItWorks: string;
}

export interface GeneratedResponses {
  situationalInsight: string;
  good: ResponseScript;
  better: ResponseScript;
  best: ResponseScript;
}

export type TonalAdjustment =
  | 'warmer'
  | 'firmer'
  | 'less emotional'
  | 'more natural'
  | 'confident'
  | 'shorter'
  | 'professional'
  | 'casual'
  | 'empathetic'
  | 'direct';

export type CommunicationObjective =
  | 'Set a Boundary'
  | 'Express Empathy'
  | 'Decline Gracefully'
  | 'Ask for What I Need'
  | 'Apologize Authentically'
  | 'Give Constructive Feedback'
  | 'Address Conflict'
  | 'Follow Up Politely';

export type RecipientType =
  | 'Colleague / Boss'
  | 'Close Friend'
  | 'Family Member'
  | 'Partner / Date'
  | 'Client / Customer'
  | 'Acquaintance / Other';

export interface SavedItem {
  id: string;
  boardId: string;
  title: string;
  text: string;
  whyItWorks?: string;
  level?: ResponseLevel;
  category?: string;
  createdAt: string;
  situation?: string;
  tags?: string[];
}

export interface Board {
  id: string;
  name: string;
  description: string;
  iconName: string;
  createdAt: string;
  itemCount?: number;
}

export interface AdviceCard {
  id: string;
  title: string;
  category: string;
  dilemma: string;
  principle: string;
  good: string;
  better: string;
  best: string;
  whyItWorks: string;
  tags: string[];
}

export type CardLayoutType = 'editorial' | 'minimal-frame' | 'bold-poster' | 'warm-literary';

export interface CardGraphicConfig {
  text: string;
  attribution: string;
  title?: string;
  theme: 'dark-charcoal' | 'warm-cream' | 'muted-teal' | 'editorial' | 'terracotta';
  layout?: CardLayoutType;
  aspect: '1:1' | '9:16' | '16:9';
  fontSize: 'sm' | 'md' | 'lg';
  showBranding: boolean;
}

export interface UserPreferences {
  name: string;
  communicationStyle: string;
  defaultRecipient: RecipientType;
  defaultObjective: CommunicationObjective;
  preferredLevel: ResponseLevel;
}
