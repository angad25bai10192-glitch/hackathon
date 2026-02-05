
export interface ApiMessage {
  sender: 'scammer' | 'user';
  text: string;
  timestamp: number;
}

export interface ApiMetadata {
  channel?: string;
  language?: string;
  locale?: string;
}

export interface ApiRequest {
  sessionId: string;
  message: ApiMessage;
  conversationHistory: ApiMessage[];
  metadata?: ApiMetadata;
}

/** 
 * Official response format for the REST API as requested in Section 4.
 */
export interface ApiResponse {
  status: 'scam_detected' | 'in_progress' | 'safe';
  reply: string;
  raw_intelligence?: Intelligence; // Internal but useful for the dashboard
}

export interface Intelligence {
  bankAccounts: string[];
  upiIds: string[];
  phishingLinks: string[];
  phoneNumbers: string[];
  suspiciousKeywords: string[];
}

export interface AnalysisResponse {
  scam_detected: boolean;
  scam_probability: number;
  reasoning: string;
  reply: string;
  intel: Intelligence;
}

export interface Message {
  id: string;
  role: 'scammer' | 'honeypot';
  text: string;
  timestamp: Date;
  rawRequest?: any;
  rawResponse?: any;
}

export interface ChatSession {
  sessionId: string;
  messages: Message[];
  totalIntel: Intelligence;
  isScam: boolean;
  latestProbability: number;
  status: 'idle' | 'analyzing' | 'active' | 'handoff' | 'submitted';
  agentNotes: string;
  metadata?: ApiMetadata;
}
