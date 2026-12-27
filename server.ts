import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

function getPort(): number {
  const portArgIndex = process.argv.indexOf('--port');
  if (portArgIndex !== -1 && process.argv[portArgIndex + 1]) {
    const parsed = parseInt(process.argv[portArgIndex + 1], 10);
    if (!isNaN(parsed)) return parsed;
  }
  return Number(process.env.PORT) || 3000;
}

function getHost(): string {
  const hostArgIndex = process.argv.indexOf('--host');
  if (hostArgIndex !== -1 && process.argv[hostArgIndex + 1]) {
    return process.argv[hostArgIndex + 1];
  }
  return '0.0.0.0';
}

const PORT = getPort();
const HOST = getHost();

app.use(express.json());

// Helper to check Gemini availability
const hasApiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');

let ai: GoogleGenAI | null = null;
if (hasApiKey) {
  ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Status endpoint
app.get('/api/status', (_req: Request, res: Response) => {
  res.json({
    liveAiAvailable: Boolean(ai),
    provider: ai ? 'Google Gemini AI (Multi-Model Pool)' : 'Curated Situational Engine',
    mode: ai ? 'live-gemini' : 'curated-demo',
  });
});

// Response generation endpoint
// Banned cliché phrases that sound like corporate templates, robotic filler, or overly dramatic therapy-speak
const BANNED_CLICHES = [
  'communicate my perspective directly',
  'rather than letting ambiguity linger',
  'to make sure expectations are aligned',
  'here is what i need moving forward',
  'so there is no ambiguity between us',
  'no ambiguity between us',
  'letting ambiguity linger',
  'regarding ',
  'in regards to',
  'with regards to',
  'as per the situation',
  'i wanted to share my perspective directly',
  'without starting an argument',
  'express how disappointed i am',
  'i love our bond',
  'protect my well-being',
  'protect our well-being',
  'honor this line',
  'unhealthy strain on our dynamic',
  'unhealthy dynamic',
  'step back from it so that our connection',
  'step back so our connection',
  'this is a line i need to hold',
  'crossing a boundary for me and i need to step back',
  'our bond is one of the things i cherish',
  'respect our bond',
];

interface GeneratedResponseOutput {
  situationalInsight: string;
  good: { text: string; whyItWorks: string };
  better: { text: string; whyItWorks: string };
  best: { text: string; whyItWorks: string };
}

function sanitizeOrReject(text: string, situation: string): { cleanText: string; isAcceptable: boolean } {
  if (!text || typeof text !== 'string') return { cleanText: '', isAcceptable: false };

  let cleaned = text.trim();
  cleaned = cleaned.replace(/^["'“\s]+|["'”\s]+$/g, '');

  const lower = cleaned.toLowerCase();

  // Check for banned clichés
  for (const phrase of BANNED_CLICHES) {
    if (lower.includes(phrase)) {
      return { cleanText: cleaned, isAcceptable: false };
    }
  }

  // Detect if 4+ consecutive words from the user's situation are embedded in the output
  const situationWords = situation
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(Boolean);

  if (situationWords.length >= 4) {
    for (let i = 0; i <= situationWords.length - 4; i++) {
      const shingle = situationWords.slice(i, i + 4).join(' ');
      const commonPhrases = [
        'i want to make',
        'want to make sure',
        'make sure we are',
        'i need to be',
        'i would like to',
        'can we talk about',
        'let me know if',
      ];
      if (commonPhrases.includes(shingle)) continue;
      if (lower.includes(shingle)) {
        return { cleanText: cleaned, isAcceptable: false };
      }
    }
  }

  // Disallow starting with "Regarding" or "About"
  if (/^regarding\b/i.test(cleaned) || /^in regards to\b/i.test(cleaned) || /^about\b.*:/i.test(cleaned)) {
    return { cleanText: cleaned, isAcceptable: false };
  }

  return { cleanText: cleaned, isAcceptable: true };
}

function validateAndSanitizeResponse(
  candidate: any,
  situation: string
): GeneratedResponseOutput | null {
  if (
    !candidate ||
    !candidate.good?.text ||
    !candidate.better?.text ||
    !candidate.best?.text ||
    !candidate.situationalInsight
  ) {
    return null;
  }

  const goodCheck = sanitizeOrReject(candidate.good.text, situation);
  const betterCheck = sanitizeOrReject(candidate.better.text, situation);
  const bestCheck = sanitizeOrReject(candidate.best.text, situation);

  if (!goodCheck.isAcceptable || !betterCheck.isAcceptable || !bestCheck.isAcceptable) {
    return null;
  }

  return {
    situationalInsight: candidate.situationalInsight.trim(),
    good: {
      text: goodCheck.cleanText,
      whyItWorks: candidate.good.whyItWorks?.trim() || 'Clear, direct, and sets an honest baseline.',
    },
    better: {
      text: betterCheck.cleanText,
      whyItWorks: candidate.better.whyItWorks?.trim() || 'Thoughtful and emotionally aware, balancing honesty with care.',
    },
    best: {
      text: bestCheck.cleanText,
      whyItWorks: candidate.best.whyItWorks?.trim() || 'High-EQ resolution that de-escalates tension and preserves mutual dignity.',
    },
  };
}

// Response generation endpoint
app.post('/api/generate-responses', async (req: Request, res: Response) => {
  const { situation, objective, recipient, adjustments = [], customNotes = '' } = req.body;

  if (!situation || typeof situation !== 'string') {
    return res.status(400).json({ error: 'Situation description is required.' });
  }

  // If live Gemini is configured, use it with structured JSON schema
  if (ai) {
    try {
      const adjustmentInstructions = adjustments.length > 0 
        ? `Applied tone and nuance controls: ${adjustments.join(', ')}.` 
        : 'Tone: Natural, balanced, dignified.';

      const systemInstruction = `You are the lead communication craftsperson and dialogue coach for "Ask Jordi Johnny", a premium emotional communication companion.
Your mission is to write 3 distinct, thoughtful, practical scripts (Good, Better, Best) tailored specifically to the user's dilemma.

CRITICAL ARCHITECTURAL CONSTRAINTS:
1. CLASSIFY SCENARIO & CALIBRATE INTENSITY FIRST:
   Before generating, identify the specific interpersonal dynamic, relationship, and proportionate intensity:
   - Light but hurtful teasing / banter / jokes among friends: Keep it calm, conversational, and low-drama. Acknowledge the other person probably didn't intend harm, explain clearly that the jokes sting or embarrass the user, and make a simple, clean request to stop. NEVER use dramatic therapy-speak like "stepping back", "protecting my well-being", "unhealthy dynamics", or setting a major boundary unless the user explicitly requested that.
   - Broken promises or reliability issues: Calm, honest vulnerability addressing reliability.
   - Unreturned loans / money: Unambiguous financial boundaries and repayment alignment.
   - Workplace attribution / credit: Poised, professional ownership and credit.
   - Disagreements or misunderstandings: Collaborative clarity, untangling mixed signals without blame.
   - Serious disrespect: Composed, dignified, firm standards.
   - Minor requests or adjustments: Proportionate, casual, friendly.
   DO NOT treat every uncomfortable situation as a serious boundary violation.

2. PRESERVE THE USER'S ACTUAL INTENT:
   - Do NOT assume the user loves someone, wants to preserve the relationship at all costs, or wants distance.
   - Do NOT escalate a simple request into an ultimatum or a long emotional speech.
   - Do NOT invent feelings, promises, deadlines, or events not mentioned by the user.

3. OUTPUT IS THE EXACT FIRST-PERSON WORDS TO SPEAK OR TEXT:
   The fields "good.text", "better.text", and "best.text" must contain ONLY the exact words the user says or texts to the recipient (e.g., "Hey, can we talk?", "Hey, quick thing one-on-one...", "I wanted to check in...").

4. NEVER INSERT THE USER'S SITUATION OR INSTRUCTIONS INTO THE RESPONSE:
   - NEVER quote or echo the user's situation description.
   - NEVER start responses with "Regarding...", "In reference to...", "About the fact that...", or "As per...".
   - NEVER repeat the user's meta-instructions (e.g. if the user says "I want to express how disappointed I am without starting an argument", do NOT write "I want to express how disappointed I am without starting an argument"). Embody that intent naturally in the phrasing.

5. ABSOLUTELY NO CORPORATE FILLER OR DRAMATIC THERAPY CLICHÉS:
   - BANNED: "I wanted to communicate my perspective directly"
   - BANNED: "Rather than letting ambiguity linger"
   - BANNED: "To make sure expectations are aligned"
   - BANNED: "Here is what I need moving forward"
   - BANNED: "So there is no ambiguity between us"
   - BANNED: "I love our bond"
   - BANNED: "Protect my well-being"
   - BANNED: "Unhealthy strain on our dynamic"
   - BANNED: "Step back so our connection stays healthy"
   - BANNED: "This is a line I need to hold"

6. THREE MEANINGFULLY DISTINCT TIERS:
   - GOOD: Brief, natural, and direct (1-2 sentences). Functional, friendly, addresses the situation without making a big scene.
   - BETTER: Adds relevant context, nuance, and empathy (2-3 sentences). Acknowledges shared history or dynamics with tact.
   - BEST: The most complete, situation-specific version, still proportionate and natural (2-4 sentences). Masterfully resolves tension without awkwardness.

7. VISIBLE TONAL RESPONSIVENESS:
   - "warmer": soften the opening, lead with care or appreciation.
   - "firmer": crisp boundary, zero hedging, direct truth without apology.
   - "more natural" / "casual": spoken conversational cadence, contractions, relaxed phrasing.
   - "shorter": 1-2 punchy, essential sentences.
   - "less emotional": calm, objective, grounded in observable facts.
   - "confident": steady, poised, zero self-diminishing words.
   - "professional": executive poise and clarity (for workplace).

8. SITUATIONAL INSIGHT: Provide a 1-sentence empathetic insight about what emotional dynamic is occurring.
9. WHY THIS WORKS: Provide a concise, psychologically grounded 1-2 sentence explanation for each tier.`;

      const prompt = `USER SITUATION: "${situation}"
COMMUNICATION OBJECTIVE: "${objective || 'Clear, respectful communication'}"
RECIPIENT / RELATIONSHIP: "${recipient || 'Relevant person'}"
${adjustmentInstructions}
${customNotes ? `ADDITIONAL USER CONTEXT / CONSTRAINTS: "${customNotes}"` : ''}

Generate the 3 response levels (Good, Better, Best) and the situational insight according to the schema. Remember: write ONLY the actual message to be spoken/sent, with ZERO repetition of the situation prompt or corporate clichés.`;

      // Valid models to try in order of responsiveness
      const modelsToTry = ['gemini-3.8-flash'];
      let lastErr: unknown = null;

      for (const modelName of modelsToTry) {
        try {
          const geminiPromise = ai.models.generateContent({
            model: modelName,
            contents: prompt,
            config: {
              systemInstruction,
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  situationalInsight: {
                    type: Type.STRING,
                    description: 'A 1-sentence empathetic insight about what emotional dynamic is occurring.',
                  },
                  good: {
                    type: Type.OBJECT,
                    properties: {
                      text: { type: Type.STRING, description: 'Direct, clear, functional response spoken or sent to recipient.' },
                      whyItWorks: { type: Type.STRING, description: 'Why this works in 1-2 concise sentences.' },
                    },
                    required: ['text', 'whyItWorks'],
                  },
                  better: {
                    type: Type.OBJECT,
                    properties: {
                      text: { type: Type.STRING, description: 'Emotionally aware, warmer response with clean boundaries.' },
                      whyItWorks: { type: Type.STRING, description: 'Why this works in 1-2 concise sentences.' },
                    },
                    required: ['text', 'whyItWorks'],
                  },
                  best: {
                    type: Type.OBJECT,
                    properties: {
                      text: { type: Type.STRING, description: 'Masterfully phrased, high-EQ response that preserves dignity and trust.' },
                      whyItWorks: { type: Type.STRING, description: 'Why this works in 1-2 concise sentences.' },
                    },
                    required: ['text', 'whyItWorks'],
                  },
                },
                required: ['situationalInsight', 'good', 'better', 'best'],
              },
            },
          });

          const geminiResponse: any = await Promise.race([
            geminiPromise,
            new Promise((_, reject) => setTimeout(() => reject(new Error('Model timeout after 4000ms')), 4000)),
          ]);

          const responseText = geminiResponse.text;
          if (responseText) {
            const parsed = JSON.parse(responseText.trim());
            const validated = validateAndSanitizeResponse(parsed, situation);
            if (validated) {
              return res.json({
                source: 'gemini-live',
                model: modelName,
                data: validated,
              });
            } else {
              console.warn(`Model ${modelName} response did not pass Ask Jordi Johnny quality gate, using vetted situational engine.`);
            }
          }
        } catch (mErr: unknown) {
          lastErr = mErr;
        }
      }
      console.warn('All live Gemini models temporarily unavailable or failed quality gate, using dynamic situational engine:', lastErr);
    } catch (err: unknown) {
      console.warn('Gemini generation caught outer error, using dynamic situational engine:', err);
    }
  }

  // Dynamic Situational Engine (Situation-specific, never generic salary template unless requested)
  const fallbackResponse = generateCuratedResponse({ situation, objective, recipient, adjustments, customNotes });
  return res.json({
    source: hasApiKey ? 'curated-fallback' : 'curated-demo',
    model: null,
    data: fallbackResponse,
    notice: hasApiKey
      ? 'Live AI service experienced high upstream demand. Responses dynamically generated using Ask Jordi Johnny situational engine.'
      : 'Generated using Ask Jordi Johnny Dynamic Engine (Demo Mode). Connect Gemini API key for live AI inference.',
  });
});

// Quote generation endpoint for Create Card Studio
app.post('/api/generate-quote', async (req: Request, res: Response) => {
  const { topic, style = 'Encouraging' } = req.body;

  if (!topic || typeof topic !== 'string' || !topic.trim()) {
    return res.status(400).json({ error: 'Topic is required.' });
  }

  const cleanTopic = topic.trim();
  const cleanStyle = (typeof style === 'string' && style.trim()) ? style.trim() : 'Encouraging';

  if (ai) {
    try {
      const systemInstruction = `You are a master essayist and emotional philosopher for "Ask Jordi Johnny", a premium emotional communication companion.
Your mission is to compose a single, unforgettable, original quote tailored specifically to the user's chosen topic and emotional style.

CRITICAL REQUIREMENTS:
1. STRICTLY SHORT & MEMORABLE: The quote MUST be between 5 and 18 words total. Never exceed 18 words. Aim for 8-14 words.
2. ONE SINGLE SENTENCE: Output exactly one punchy sentence. Never write multiple sentences or explanatory preamble.
3. ZERO CLICHES: Never use cliché slogans ("believe in yourself", "hustle hard", "reach for the stars").
4. SPECIFIC TO TOPIC: Ground the quote in the real emotional nuances of "${cleanTopic}".
5. REFLECT THE STYLE:
   - "Encouraging": uplifting, steady, quiet empowering truth.
   - "Calm": unhurried, peaceful stillness, serene clarity.
   - "Bold": uncompromising, sharp clarity, firm boundary, sovereign dignity.
   - "Healing": gentle, restorative, tender resilience, quiet release.
   - "Self-Love": honoring your inherent worth, internal loyalty.

FEW-SHOT EXAMPLES OF DESIRED LENGTH & DEPTH:
- "A boundary is the quiet perimeter where your self-respect begins." (10 words)
- "You do not need permission to outgrow what depletes you." (9 words)
- "Peace is the unhurried center that knows the storm will pass." (11 words)
- "Talk to yourself like someone you love with your whole heart." (11 words)
- "Your voice does not have to be loud to carry weight." (10 words)
- "Never negotiate your worth with people committed to misunderstanding you." (10 words)

6. CARD TITLE: A crisp 1 to 3 word uppercase title suitable for the card header (e.g., "SELF-RESPECT", "QUIET CLARITY", "THE LINE", "UNHURRIED").
7. ATTRIBUTION: Provide a clean attribution label, default to "Ask Jordi Johnny".`;

      const prompt = `TOPIC: "${cleanTopic}"
STYLE: "${cleanStyle}"

Generate ONE single, short, memorable quote of 5 to 18 words maximum according to the schema.`;

      const modelsToTry = ['gemini-3.6-flash', 'gemini-3.8-flash', 'gemini-flash-latest'];
      let lastErr: unknown = null;

      for (const modelName of modelsToTry) {
        try {
          const geminiPromise = ai.models.generateContent({
            model: modelName,
            contents: prompt,
            config: {
              systemInstruction,
              responseMimeType: 'application/json',
              responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                    quote: {
                      type: Type.STRING,
                      description: 'A single, short, memorable quote strictly between 5 and 18 words.',
                    },
                    title: {
                      type: Type.STRING,
                      description: 'A 1-3 word uppercase title for the card header.',
                    },
                    attribution: {
                      type: Type.STRING,
                      description: 'Attribution string (default: Ask Jordi Johnny).',
                    },
                  },
                  required: ['quote', 'title'],
                },
              },
          });

          const geminiResponse: any = await Promise.race([
            geminiPromise,
            new Promise((_, reject) => setTimeout(() => reject(new Error('Model timeout after 6000ms')), 6000)),
          ]);

          const responseText = geminiResponse.text;
          if (responseText) {
            const parsed = JSON.parse(responseText.trim());
            let quoteText = parsed.quote.replace(/^["“\s]+|["”\s]+$/g, '').trim();

            // Post-processing guard: If model returned multiple sentences, take the first sentence
            const sentenceMatch = quoteText.match(/^[^.!?]+[.!?]?/);
            if (sentenceMatch) {
              const firstSentence = sentenceMatch[0].trim();
              if (firstSentence.split(/\s+/).length >= 4) {
                quoteText = firstSentence;
              }
            }

            // Word count limit guard: trim if exceeds 18 words
            const words = quoteText.split(/\s+/);
            if (words.length > 18) {
              quoteText = words.slice(0, 18).join(' ');
              if (!quoteText.endsWith('.')) quoteText += '.';
            }

            return res.json({
              source: 'gemini-live',
              model: modelName,
              data: {
                quote: quoteText,
                title: parsed.title ? parsed.title.toUpperCase().trim() : cleanTopic.toUpperCase(),
                attribution: parsed.attribution?.trim() || 'Ask Jordi Johnny',
                style: cleanStyle,
                topic: cleanTopic,
              },
            });
          }
        } catch (mErr: unknown) {
          lastErr = mErr;
        }
      }
      console.warn('All live Gemini models for quote generation temporarily unavailable, using dynamic fallback:', lastErr);
    } catch (err: unknown) {
      console.warn('Gemini quote generation outer error, using dynamic fallback:', err);
    }
  }

  // Dynamic curated quote generator
  const fallbackQuote = generateCuratedQuote(cleanTopic, cleanStyle);
  return res.json({
    source: hasApiKey ? 'curated-fallback' : 'curated-demo',
    model: null,
    data: fallbackQuote,
    notice: hasApiKey
      ? 'Live AI service experienced high upstream demand. Quote dynamically generated using Ask Jordi Johnny editorial engine.'
      : 'Generated using Ask Jordi Johnny Curated Engine (Demo Mode). Connect Gemini API key for live AI inference.',
  });
});

// Dynamic curated quote generator based on style and topic (concise 5-18 words)
function generateCuratedQuote(topic: string, style: string) {
  const tLower = topic.toLowerCase();
  const sLower = style.toLowerCase();

  const isBoundary = tLower.includes('boundar') || tLower.includes('no') || tLower.includes('limit') || tLower.includes('line');
  const isHealing = tLower.includes('heal') || tLower.includes('hurt') || tLower.includes('pain') || tLower.includes('grief') || sLower.includes('healing');
  const isSelfLove = tLower.includes('self') || tLower.includes('worth') || tLower.includes('respect') || sLower.includes('self-love');
  const isConfidence = tLower.includes('confiden') || tLower.includes('courage') || tLower.includes('speak') || tLower.includes('brave');
  const isRelationship = tLower.includes('relation') || tLower.includes('friend') || tLower.includes('partner') || tLower.includes('love');

  // Curated concise 5-18 word quotes
  let quotes: Array<{ quote: string; title: string }> = [];

  if (sLower.includes('bold')) {
    if (isBoundary) {
      quotes = [
        { quote: "A boundary is the quiet perimeter where your self-respect begins.", title: "UNAPOLOGETIC BOUNDARIES" },
        { quote: "You do not need permission to outgrow what depletes your spirit.", title: "SOVEREIGN CLARITY" },
        { quote: "Clear is kind. Speak what is true without defense or apology.", title: "RADICAL CANDOR" },
        { quote: "Stop setting yourself on fire to keep everyone else warm.", title: "THE FIRM LINE" },
      ];
    } else if (isConfidence || isSelfLove) {
      quotes = [
        { quote: "Confidence is knowing that someone else's disapproval cannot break your foundation.", title: "UNSHAKABLE" },
        { quote: "Never negotiate your worth with people committed to misunderstanding you.", title: "OWN YOUR ROOM" },
        { quote: "Those meant to hear your voice will not require subtitles.", title: "RECLAIM YOUR VOICE" },
      ];
    } else {
      quotes = [
        { quote: "Courage is deciding your peace matters more than momentary comfort.", title: "FIERCE INTEGRITY" },
        { quote: "When you stop rescuing others from discomfort, your own life begins.", title: "TAKE YOUR SPACE" },
        { quote: "You owe no explanations for protecting the peace you worked for.", title: "QUIET POWER" },
      ];
    }
  } else if (sLower.includes('calm')) {
    if (isHealing) {
      quotes = [
        { quote: "Healing does not rush. Allow stillness to mend what noise broke.", title: "QUIET RESTORATION" },
        { quote: "Peace is the unhurried center that knows the storm will pass.", title: "THE CALM CENTER" },
        { quote: "Breathe. You do not have to carry everything all at once.", title: "EXHALE" },
      ];
    } else if (isBoundary) {
      quotes = [
        { quote: "You can hold a boundary with absolute stillness in your voice.", title: "GENTLE STRENGTH" },
        { quote: "Never match someone else's frantic urgency with your own peace.", title: "PAUSE AND CENTER" },
        { quote: "A quiet 'no' carries more authority than a panicked explanation.", title: "STILL WATERS" },
      ];
    } else {
      quotes = [
        { quote: "Not every thought demands a reply. Give yourself breathing room.", title: "BREATHING ROOM" },
        { quote: "Ground yourself here. Nothing needs to be defended or proven today.", title: "UNHURRIED GRACE" },
        { quote: "There is immense power in choosing silence over reactive noise.", title: "STILL PRESENCE" },
      ];
    }
  } else if (sLower.includes('healing')) {
    quotes = [
      { quote: "Be tender with the parts of you that fought to survive.", title: "TENDER RESILIENCE" },
      { quote: "Healing is discovering you are wider than the wounds you carry.", title: "SOFTENING FORWARD" },
      { quote: "Give yourself permission to soften where you once had to harden.", title: "SACRED RECOVERY" },
      { quote: "Your pace is not a failure; it is your healing process.", title: "HONOR YOUR PACE" },
    ];
  } else if (sLower.includes('self-love')) {
    quotes = [
      { quote: "Belonging to yourself is more vital than universal approval.", title: "INTERNAL LOYALTY" },
      { quote: "Talk to yourself like someone you love with your entire heart.", title: "SACRED BELONGING" },
      { quote: "Honoring your needs is the basic maintenance of self-respect.", title: "HONOR YOUR WORTH" },
      { quote: "You are not an afterthought in your own life. Step forward.", title: "SOVEREIGN VALUE" },
    ];
  } else {
    // Encouraging
    if (isRelationship) {
      quotes = [
        { quote: "Honesty in a relationship is always kinder than comfortable pretense.", title: "SAFE CONVERSATIONS" },
        { quote: "When we speak with empathy, tension turns into an unexpected bridge.", title: "BRIDGES OVER WALLS" },
      ];
    } else if (isConfidence) {
      quotes = [
        { quote: "Your voice does not have to be loud to carry weight.", title: "FIND YOUR VOICE" },
        { quote: "Every honest sentence you speak strengthens who you are becoming.", title: "COURAGE TO SPEAK" },
      ];
    } else {
      quotes = [
        { quote: `In moments regarding ${topic}, clarity is the truest kindness you offer.`, title: topic.toUpperCase().slice(0, 18) },
        { quote: "Trust your capacity to navigate this moment with calm grace.", title: "STEADY FORWARD" },
        { quote: "The most powerful words are born from a moment of pause.", title: "THOUGHTFUL WORDS" },
      ];
    }
  }

  const selected = quotes[Math.floor(Math.random() * quotes.length)];
  return {
    quote: selected.quote,
    title: selected.title || topic.toUpperCase(),
    attribution: 'Ask Jordi Johnny',
    style,
    topic,
  };
}

// Dynamic Situational Engine (Vetted High-EQ Responses)
function generateCuratedResponse(params: {
  situation: string;
  objective?: string;
  recipient?: string;
  adjustments?: string[];
  customNotes?: string;
}): GeneratedResponseOutput {
  const { situation, objective = 'Set a Boundary', recipient = 'Colleague / Boss', adjustments = [], customNotes = '' } = params;
  const sitLower = situation.toLowerCase();
  const recLower = recipient.toLowerCase();
  const objLower = objective.toLowerCase();

  // Tonal flags
  const isFirmer = adjustments.includes('firmer') || adjustments.includes('direct');
  const isWarmer = adjustments.includes('warmer') || adjustments.includes('empathetic');
  const isShorter = adjustments.includes('shorter');
  const isLessEmotional = adjustments.includes('less emotional');
  const isMoreNatural = adjustments.includes('more natural') || adjustments.includes('casual');
  const isConfident = adjustments.includes('confident') || adjustments.includes('more confident');
  const isProfessional = adjustments.includes('professional');

  const isWorkplace = recLower.includes('colleague') || recLower.includes('boss') || recLower.includes('client');
  const isIntimate = recLower.includes('partner') || recLower.includes('friend') || recLower.includes('family');

  // 1. SCENARIO: LIGHT BUT HURTFUL TEASING / JOKES IN FRONT OF OTHERS / BANTER
  const isTeasingOrJokes =
    sitLower.includes('joke') ||
    sitLower.includes('jokes') ||
    sitLower.includes('teas') ||
    sitLower.includes('roast') ||
    sitLower.includes('laugh it off') ||
    sitLower.includes('at my expense') ||
    sitLower.includes('punchline') ||
    sitLower.includes('making fun of') ||
    sitLower.includes('poking fun') ||
    (sitLower.includes('in front of') && (sitLower.includes('people') || sitLower.includes('others') || sitLower.includes('everyone') || sitLower.includes('friends')));

  if (isTeasingOrJokes) {
    let goodText = "Hey, I know you're just joking around, but those jokes about me in front of other people actually sting. Could you lay off those?";
    if (isShorter) goodText = "Hey, those jokes about me in front of other people actually sting. Could you ease up on them?";
    if (isFirmer) goodText = "Hey, I know it's meant in fun, but I really don't like being the punchline in front of everyone. Please stop making those jokes.";
    if (isWarmer) goodText = "Hey, I love hanging out with you, but those jokes about me in front of the group actually hurt a bit. Could we ease up on those?";
    if (isMoreNatural) goodText = "Hey, quick thing—those jokes in front of everyone actually kind of sting. Could you dial them back?";

    let betterText = "Hey, can I mention something quick? I know I usually laugh along in the moment, but when you make jokes about me in front of other people, it actually embarrasses me. I know you don't mean to hurt my feelings, but I'd really appreciate it if you eased up on those.";
    if (isFirmer) {
      betterText = "Hey, I want to be honest with you: even though I've laughed it off before, making jokes about me in front of other people bothers me. I'm asking you directly to stop making me the joke when we're in a group.";
    }
    if (isWarmer) {
      betterText = "Hey, I wanted to say something gentle. I know you're just joking around and don't mean anything by it, but jokes at my expense around others actually hurt. I wanted to tell you openly so there's no awkwardness—could you leave those out next time?";
    }
    if (isMoreNatural) {
      betterText = "Hey, quick thing between us—I know I laugh it off when you roast me in front of everyone, but honestly it's been getting to me. I know you're just having fun, but could you ease up on the jokes about me when other people are around?";
    }

    let bestText = "Hey, I wanted to bring something up just between us so it doesn't get weird. When we're hanging out with other people and you make jokes at my expense, it actually feels pretty crummy, even though I've laughed along in the moment. I know you're just having fun and aren't trying to hurt me, but I'd really appreciate it if you laid off those kinds of jokes when we're in a group. Thanks for hearing me out.";
    if (isFirmer) {
      bestText = "Hey, I wanted to talk to you one-on-one about something that's been bothering me. When you crack jokes about me around other people, it crosses the line from playful teasing into feeling disrespectful, even if that wasn't your intention. I need you to stop making jokes at my expense when we're around others. I'm telling you directly so we're completely on the same page.";
    }
    if (isWarmer) {
      bestText = "Hey, can I share something with you? You're a great friend, and I know when you joke around you're never trying to be mean. But when the jokes are about me in front of the group, it really does sting, even when I smile through it. I wanted to talk to you directly so there's no awkwardness—could you ease up on those jokes when other people are there?";
    }
    if (isMoreNatural) {
      bestText = "Hey, I wanted to bring this up casually just between the two of us. Lately when you make jokes about me in front of everyone, it actually stings a bit, even though I've laughed it off in the moment to keep things light. I know you don't mean anything bad by it, but I'd really appreciate it if you held back on those jokes around other people.";
    }

    return {
      situationalInsight: "Addressing teasing privately and acknowledging that it seemed harmless removes public embarrassment and gives the friend an easy, non-defensive way to stop.",
      good: {
        text: goodText,
        whyItWorks: "Addresses the jokes directly and casually without creating a scene or assuming malicious intent.",
      },
      better: {
        text: betterText,
        whyItWorks: "Clarifies the mixed signal of having laughed in the past, validating their intent while making a clear personal request.",
      },
      best: {
        text: bestText,
        whyItWorks: "High emotional intelligence: handles the conversation privately, assumes good faith, communicates the emotional sting clearly, and closes with warmth so things remain comfortable.",
      },
    };
  }

  // 2. SCENARIO: BROKEN PROMISES / REPEATED INCONSISTENCY / DISAPPOINTMENT WITHOUT AN ARGUMENT
  const isBrokenPromises =
    sitLower.includes('promise') ||
    sitLower.includes('commit') ||
    sitLower.includes('follow through') ||
    sitLower.includes('reliability') ||
    (sitLower.includes('break') && (sitLower.includes('word') || sitLower.includes('trust') || sitLower.includes('plan'))) ||
    (sitLower.includes('disappoint') && (sitLower.includes('argument') || sitLower.includes('fight') || sitLower.includes('care') || sitLower.includes('partner') || sitLower.includes('friend')));

  if (isBrokenPromises) {
    let goodText = "When plans or promises get made and then don't happen, it really hurts. Can we talk honestly about what's going on?";
    if (isShorter) goodText = "When promises keep falling through, it really hurts. Can we talk about how to make sure we're on the same page?";
    if (isFirmer) goodText = "When you commit to something and then don't follow through, it's really hard to rely on your word. Going forward, I need you to only agree to things you genuinely plan to do.";
    if (isWarmer) goodText = "I care about you a lot and love when we make plans, but it stings when they fall through. Can we talk about what's realistic for us?";

    let betterText = "I value our relationship, which is why I want to be honest instead of letting quiet frustration build up. When things are promised and keep falling through, it makes me feel like I can't count on what you tell me. I don't want any friction between us, so I wanted to share that openly.";
    if (isFirmer) {
      betterText = "I need to be straightforward about a pattern I'm noticing. Repeatedly making promises and not following through makes it hard to trust your word. Going forward, I need to know that a commitment is something I can actually depend on.";
    }
    if (isWarmer) {
      betterText = "Our friendship means a lot to me, which is why it stings when plans or promises we make don't happen. I know life gets chaotic, but I'd really love for us to talk about how to make sure our commitments are realistic for both of us.";
    }
    if (isMoreNatural) {
      betterText = "I wanted to be real with you instead of pretending this isn't bothering me. When you say you'll do something and it falls through, it leaves me feeling let down. I'm not trying to start a fight at all—I just want us to be honest about what we can actually commit to.";
    }

    let bestText = "I really value our relationship, and that's why I want to talk about something that's been weighing on me. When commitments are made and repeatedly broken, it leaves me feeling disappointed and unsure where we stand. I'm not bringing this up to start an argument—I'm bringing it up because your word matters to me, and I want to understand what's happening so we can be on good terms.";
    if (isFirmer) {
      bestText = "Our relationship matters to me, which is why I have to be completely candid: the pattern of broken commitments is hurting my ability to trust what you tell me. I need us to be in a place where your word is dependable. Moving forward, I'd rather hear an honest 'no' upfront than a promise that doesn't happen.";
    }
    if (isWarmer) {
      bestText = "I know you have a lot going on and don't intentionally mean to let me down. But when promises keep getting broken, it really impacts me and makes me feel like plans with me aren't a priority. Our friendship means too much to let quiet resentment build up, so I wanted to talk to you directly about how this feels.";
    }
    if (isMoreNatural) {
      bestText = "I value our friendship, which is the only reason I'm bringing this up. Lately, when you make promises and they don't happen, it stings more than you might realize. I'm not mad or trying to make you feel bad—I just want us to be real with each other about what we can actually follow through on.";
    }

    return {
      situationalInsight: "When someone repeatedly breaks commitments, unexpressed disappointment turns into quiet resentment. Addressing the pattern with calm vulnerability rather than accusation allows them to see the emotional impact without triggering defensive walls.",
      good: {
        text: goodText,
        whyItWorks: "Directly names the emotional impact without insults or hostility, opening a straightforward door for conversation.",
      },
      better: {
        text: betterText,
        whyItWorks: "Anchors the conversation in care for the relationship first, making the boundary feel protective rather than punitive.",
      },
      best: {
        text: bestText,
        whyItWorks: "Masterfully balances emotional vulnerability with an unmistakable boundary. It removes accusation, invites collaborative honesty, and preserves the dignity of both people.",
      },
    };
  }

  // 2. SCENARIO: A FRIEND BORROWING MONEY AND NOT PAYING BACK
  const isBorrowingMoney =
    sitLower.includes('borrow') ||
    sitLower.includes('lend') ||
    sitLower.includes('loan') ||
    sitLower.includes('pay back') ||
    sitLower.includes('paid back') ||
    sitLower.includes('owe') ||
    (sitLower.includes('money') && (sitLower.includes('friend') || sitLower.includes('family') || sitLower.includes('repay') || sitLower.includes('debt') || sitLower.includes('unpaid')));

  if (isBorrowingMoney) {
    let goodText = "I value our friendship, but having money between us is making things stressful. I won't be able to lend any more, and I'd like to talk about getting the previous amount settled.";
    if (isShorter) goodText = "I'm not able to lend money anymore, and I need us to set a clear plan to settle what's already outstanding.";
    if (isFirmer) goodText = "I need to be straightforward: I cannot lend any more money. We also need to set a specific date to settle what's currently outstanding.";
    if (isWarmer) goodText = "I care about you as a friend, but mixing money into our friendship has been tough for me. I can't do any more loans, and I'd love to work out a simple plan to wrap up what's currently owed.";

    let betterText = "You're a great friend, which is why I want to talk before this starts creating awkwardness between us. The money that's been borrowed and not repaid is putting a strain on me. To protect our friendship, I'm setting a personal boundary not to lend money anymore, and I'd appreciate us setting up a realistic timeline to take care of what's still open.";
    if (isFirmer) {
      betterText = "I value our connection, which is why I'm speaking up directly. Lending money repeatedly without repayment isn't working for me. Moving forward, my finances are off the table, and I need a firm schedule for when the outstanding balance will be paid back.";
    }
    if (isWarmer) {
      betterText = "I love our friendship and I'm always in your corner, but having unpaid loans between us is starting to weigh on me. I want our friendship to stay healthy, so I can't provide any more financial help. Can we sit down and agree on an easy schedule for you to pay back what's left?";
    }
    if (isMoreNatural) {
      betterText = "Hey, can we talk openly for a minute? I feel like the money stuff between us is starting to get weird, and I value our friendship too much to ignore that. I can't lend anything more, and I'd really like to set up a no-stress plan so you can pay back what's outstanding.";
    }

    let bestText = "Our friendship means a great deal to me, and that is exactly why I need to be completely honest rather than letting unspoken tension grow. Having unpaid loans lingering between us has become uncomfortable for me, and I don't want money to ever jeopardize what we have. Going forward, I'm keeping money completely separate from our friendship. Let's figure out a comfortable, realistic repayment plan for the existing amount so we can put this behind us and just be friends.";
    if (isFirmer) {
      bestText = "Because I respect our relationship, I need to address this directly: borrowing money without a clear repayment timeline is damaging our dynamic. I am drawing a hard line that I will not lend any further money, and I need you to commit to a specific date to return what is currently owed. Keeping our word with each other is essential to our friendship.";
    }
    if (isWarmer) {
      bestText = "I care about you so much and always want to be supportive in your life. But having financial debt hanging over our friendship is something that makes me really uncomfortable, and I want to protect our bond. I can't provide any more loans, but let's work together on a simple, gradual plan to clear what's outstanding so we can get back to just enjoying our time together.";
    }
    if (isMoreNatural) {
      bestText = "I value our friendship too much to dance around this. When money gets borrowed and not paid back, it creates weirdness, and I don't want that for us. I'm stepping away from lending money completely. Can we just agree on a realistic date or small payments to get the current balance settled? I'd love to just get this off our plates.";
    }

    return {
      situationalInsight: "Mixing personal relationships with unreturned loans creates an unspoken power imbalance; drawing a clean boundary protects the connection before resentment becomes irreversible.",
      good: {
        text: goodText,
        whyItWorks: "Closes the door to future borrowing immediately while asking for repayment without emotional escalation.",
      },
      better: {
        text: betterText,
        whyItWorks: "Explicitly frames the boundary as an act of protecting the friendship, inviting mutual agreement on a repayment plan.",
      },
      best: {
        text: bestText,
        whyItWorks: "Balances deep personal care with unwavering financial boundaries. It removes ambiguity, normalizes settling the debt, and preserves the dignity of both friends.",
      },
    };
  }

  // 3. SCENARIO: COWORKER TAKING CREDIT FOR WORK / ATTRIBUTION
  const isTakingCredit =
    sitLower.includes('credit') ||
    sitLower.includes('my work') ||
    sitLower.includes('stole') ||
    sitLower.includes('stealing') ||
    sitLower.includes('attribution') ||
    sitLower.includes('presented as') ||
    sitLower.includes('didn\'t credit') ||
    sitLower.includes('without acknowledging');

  if (isTakingCredit) {
    let goodText = "In the presentation today, I noticed my work was shared without acknowledging who developed it. Going forward, let's make sure project contributions are accurately attributed.";
    if (isShorter) goodText = "I noticed my deliverables were presented without attribution today. In future updates, please make sure my contributions are credited.";
    if (isFirmer) goodText = "I authored the analysis and deliverables presented today. It was concerning to see them presented as your sole work. In future updates and emails, my ownership must be explicitly credited.";

    let betterText = "I wanted to sync briefly about today's presentation. I was glad the work landed well with the team, but it felt like my ownership of the research and deliverables was left out. I value working together collaboratively, but it's important to me that our team updates clearly recognize everyone's individual contributions.";
    if (isFirmer) {
      betterText = "I wanted to speak with you directly about today's readout. I put extensive time and effort into developing those insights, and hearing them presented without mentioning my role was not okay with me. I expect accurate attribution moving forward, both in team settings and written recaps.";
    }
    if (isProfessional) {
      betterText = "I'm following up on today's stakeholder readout. I authored the core recommendations and data models shared in that meeting. To maintain transparency across our organization, please ensure my role is acknowledged in the meeting recap and any subsequent slide decks.";
    }

    let bestText = "I was glad to see the deliverables receive such strong feedback from leadership today. However, because I developed the underlying analysis and authored the core deck, it was uncomfortable seeing the work presented without attribution. I enjoy collaborating with you and want us to have mutual trust, but for our partnership to work, we both need to be transparent about who owns what. In the follow-up recap, let's make sure the credits accurately reflect each person's work.";
    if (isFirmer) {
      bestText = "I appreciate that the project generated positive discussion today. However, presenting my deliverables and insights without attributing them to my ownership undermines our working relationship. Moving forward, I expect full transparency regarding team contributions, and I will be following up with the stakeholder group to provide the detailed background and data.";
    }
    if (isProfessional) {
      bestText = "I was pleased with the positive reception to today's initiative. Given that I spearheaded the deliverables and core findings, having that work represented without attribution does not reflect our team's standard of collaboration. In the executive summary and upcoming presentations, please ensure my contributions are explicitly credited so leadership has an accurate view of project ownership.";
    }

    return {
      situationalInsight: "Addressing credit theft requires holding a firm boundary on professional ownership while focusing on factual contributions rather than emotional accusations.",
      good: {
        text: goodText,
        whyItWorks: "States the attribution oversight clearly without passive-aggressive commentary.",
      },
      better: {
        text: betterText,
        whyItWorks: "Affirms the success of the work while establishing a clear collaborative standard for crediting contributions.",
      },
      best: {
        text: bestText,
        whyItWorks: "Combines professional composure with unmistakable firmness. It ties mutual attribution to trust, calls for immediate correction in the recap, and protects your career footprint.",
      },
    };
  }

  // 4. SCENARIO: DECLINING AN INVITATION WITHOUT HURTING FEELINGS
  const isDecliningInvite =
    sitLower.includes('decline') ||
    sitLower.includes('invitation') ||
    sitLower.includes('invite') ||
    sitLower.includes('wedding') ||
    sitLower.includes('party') ||
    sitLower.includes('event') ||
    sitLower.includes('dinner') ||
    sitLower.includes('hurt feelings') ||
    sitLower.includes('rsvp') ||
    sitLower.includes('can\'t make it') ||
    sitLower.includes('cannot attend');

  if (isDecliningInvite) {
    let goodText = "Thank you so much for the invitation! I won't be able to make it this time, but I hope you have a wonderful time.";
    if (isWarmer) goodText = "Thank you so much for thinking of me! I'm sorry to miss it, but I'm sending you so much love and hope the celebration is wonderful.";
    if (isShorter) goodText = "Thank you for the invite! I won't be able to attend, but I hope you have a fantastic time.";

    let betterText = "I really appreciate you including me! My schedule is pretty packed right now so I won't be able to make it, but I'm cheering you on and would love to catch up one-on-one soon.";
    if (isWarmer) {
      betterText = "It means so much that you invited me, and I'd love to be there, but I'm completely tapped out on energy this week and need to rest. Let's please grab coffee soon once things settle down—I'd love to hear all about it!";
    }
    if (isFirmer) {
      betterText = "Thank you for the invitation. Unfortunately, I won't be able to attend due to prior commitments, but I wanted to let you know promptly so you have an accurate headcount. Have a great event!";
    }

    let bestText = "Thank you so much for thinking of me—it truly means a lot to be included. Unfortunately, I won't be able to join this time because my bandwidth is fully committed. I'm so excited for you and hope it's an incredible event, and I'd love to find a quiet window for us to catch up properly soon.";
    if (isWarmer) {
      bestText = "I was so touched to receive your invitation! As much as I would love to celebrate with you, I've had to make a conscious effort not to overextend myself right now, so I'll have to sit this one out. You are going to have the best time, and I'd love to treat you to lunch or tea next month to celebrate together.";
    }
    if (isMoreNatural) {
      bestText = "Thank you so much for thinking of me! I really wish I could make it, but things are super full on my end right now so I won't be able to come. I hope it's an amazing turnout, and let's definitely catch up soon!";
    }

    return {
      situationalInsight: "Declining invitations succeeds when warmth and promptness lead the response, letting the host feel valued while keeping your boundary guilt-free.",
      good: {
        text: goodText,
        whyItWorks: "Expresses prompt gratitude and delivers a polite, clean decline without fabricated excuses.",
      },
      better: {
        text: betterText,
        whyItWorks: "Validates the personal connection and counters the decline by offering an alternative one-on-one catch-up.",
      },
      best: {
        text: bestText,
        whyItWorks: "Deeply honors the recipient's gesture, provides a graceful and un-defensive boundary, and leaves warmth and mutual goodwill completely intact.",
      },
    };
  }

  // 5. SCENARIO: WORKLOAD / WEEKEND / AFTER-HOURS PUSHBACK WITH BOSS
  const isWorkload =
    sitLower.includes('weekend') ||
    sitLower.includes('saturday') ||
    sitLower.includes('sunday') ||
    sitLower.includes('after hours') ||
    sitLower.includes('late email') ||
    sitLower.includes('overtime') ||
    sitLower.includes('workload') ||
    sitLower.includes('bandwidth') ||
    sitLower.includes('plate is full') ||
    (sitLower.includes('boss') && (sitLower.includes('work') || sitLower.includes('task')));

  if (isWorkload) {
    let goodText = "I received your request, but my plate is currently full and I won't be able to take this on before Monday.";
    if (isShorter) goodText = "I'm fully committed on core deliverables right now and cannot take on extra tasks before the weekend.";
    if (isFirmer) goodText = "I cannot take this on over the weekend. I am fully allocated through today and can review this first thing Monday morning.";

    let betterText = "Thanks for flagging this. Taking this on today would delay our primary deliverables. Let me know if you would like me to deprioritize another task to make room for this, or if I should tackle it Monday morning.";
    if (isFirmer) {
      betterText = "I have reviewed my deliverables for today and am at full capacity. I am not available to work over the weekend, so I will prioritize this first thing Monday. If it cannot wait, please let me know who can take ownership.";
    }

    let bestText = "I want to ensure this gets the thorough attention it requires. My bandwidth is fully allocated to our core milestones through the end of today, so I will prioritize this first thing Monday morning. If this needs immediate turnaround before then, please let me know which current deliverable I should pause to create space.";
    if (isFirmer) {
      bestText = "I've reviewed my commitments for today and am fully allocated to our primary commitments. I cannot take on additional assignments over the weekend without compromising quality. I will review this promptly on Monday morning, or you can reassign it if the timeline is non-negotiable.";
    }

    return {
      situationalInsight: "Pushing back on urgent workplace demands is most effective when framed around prioritization and quality rather than personal reluctance.",
      good: {
        text: goodText,
        whyItWorks: "Directly states capacity limits without over-apologizing.",
      },
      better: {
        text: betterText,
        whyItWorks: "Frames workload around organizational trade-offs, putting the sequencing decision back on the manager.",
      },
      best: {
        text: bestText,
        whyItWorks: "Demonstrates executive poise: safeguards quality, upholds personal boundaries, and handles capacity constraints with transparent professional maturity.",
      },
    };
  }

  // 6. SCENARIO: SALARY / COMPENSATION / PROMOTION
  const isRaise =
    sitLower.includes('raise') ||
    sitLower.includes('salary') ||
    sitLower.includes('compensation') ||
    sitLower.includes('promotion') ||
    sitLower.includes('pay increase');

  if (isRaise) {
    let goodText = "I've taken on several expanded responsibilities recently and would like to schedule time to discuss adjusting my compensation.";
    if (isShorter) goodText = "I'd like to schedule time to review my compensation in light of my recent expanded responsibilities.";

    let betterText = "Over the past year, my scope has expanded beyond my original role to lead key deliverables. I'd love to set up 20 minutes to review my recent contributions and discuss aligning my compensation with this level of responsibility.";
    if (isConfident) {
      betterText = "Given the expanded scope and additional responsibilities I've taken on, I'd like to schedule time this week to review my compensation to ensure it reflects the value I'm currently delivering.";
    }

    let bestText = "I'm really proud of the work we've accomplished, and my day-to-day role has naturally evolved to include managing higher-impact deliverables. In light of this expanded scope and market alignment for this level of contribution, I would like to formally discuss adjusting my base compensation. When would be a good window for us to connect on this?";
    if (isFirmer) {
      bestText = "I've consistently delivered on the expanded responsibilities I've absorbed over the past several months. To ensure my compensation accurately reflects the increased scope and impact of my current role, I would like to schedule time to review my salary before the upcoming review cycle.";
    }

    return {
      situationalInsight: "Asking for compensation succeeds when framed as an objective review of increased scope and business value, rather than a personal or emotional appeal.",
      good: {
        text: goodText,
        whyItWorks: "Directly states the topic without beating around the bush, setting a clear agenda for conversation.",
      },
      better: {
        text: betterText,
        whyItWorks: "Anchors the conversation to documented scope expansion, demonstrating professional maturity and mutual value.",
      },
      best: {
        text: bestText,
        whyItWorks: "Demonstrates executive poise: highlights demonstrable impact, frames the request as a positive professional alignment, and closes with a clear scheduling prompt.",
      },
    };
  }

  // 7. SCENARIO: CUSTOMER SERVICE / ORDER DELAYS
  const isCustomerDelay =
    sitLower.includes('customer') ||
    sitLower.includes('client') ||
    sitLower.includes('order') ||
    sitLower.includes('shipping') ||
    sitLower.includes('package') ||
    sitLower.includes('delivery') ||
    sitLower.includes('tracking');

  if (isCustomerDelay) {
    let goodText = "We apologize for the delay with your order. We are looking into the shipping status and will update you shortly.";
    let betterText = "Thank you for reaching out, and I am so sorry for the delay with your order. I am currently checking with our fulfillment team to get an updated tracking status and will follow up with you by the end of today.";
    let bestText = "Thank you for bringing this to our attention, and please accept our sincere apologies for the delay. We know you are eager to receive your items, and missing your delivery timeline is not the standard we aim to provide. I have escalated this directly with our carrier to pinpoint the exact delivery window, and I will personally follow up with you with a concrete update. We deeply appreciate your patience.";

    return {
      situationalInsight: "When customers face delays, defensiveness breeds distrust; proactive ownership, empathy, and a verified timeline de-escalate tension immediately.",
      good: {
        text: goodText,
        whyItWorks: "Acknowledges the issue promptly without evading responsibility.",
      },
      better: {
        text: betterText,
        whyItWorks: "Validates customer frustration and provides a clear time-bound commitment for the next follow-up.",
      },
      best: {
        text: bestText,
        whyItWorks: "Combines authentic customer empathy, executive accountability, and a personal commitment to resolution.",
      },
    };
  }

  // 8. SCENARIO: CHRONIC LATENESS OR FLAKING
  const isLateOrCancel =
    sitLower.includes('cancel') ||
    sitLower.includes('canceling') ||
    sitLower.includes('flake') ||
    sitLower.includes('flaking') ||
    sitLower.includes('always late') ||
    sitLower.includes('showing up late');

  if (isLateOrCancel) {
    let goodText = "I understand things come up, but canceling on short notice makes it tough for me to reschedule my evening.";
    let betterText = "I understand that unexpected things happen, but because I cleared my evening for our plans, I felt disappointed having to cancel at the last minute. Going forward, let's only lock in times when your schedule is truly free.";
    let bestText = "I value our friendship and spending time together, which is why I want to be open about how late cancellations land with me. When plans are changed right before we meet, it leaves me in a bind with my schedule. I'd love to catch up, but let's make sure we only put dates on the calendar when we can both definitely make it.";

    return {
      situationalInsight: "Addressing chronic lateness requires addressing the impact on your time rather than attacking the other person's character.",
      good: {
        text: goodText,
        whyItWorks: "Communicates the personal inconvenience without passive-aggressive remarks.",
      },
      better: {
        text: betterText,
        whyItWorks: "Separates understanding their circumstances from setting a standard for future commitments.",
      },
      best: {
        text: bestText,
        whyItWorks: "Frames the conversation around mutual respect and schedule predictability, eliminating friction while holding firm accountability.",
      },
    };
  }

  // 9. SCENARIO: AUTHENTIC APOLOGY / OWNING A MISTAKE
  const isApology =
    objLower.includes('apologiz') ||
    sitLower.includes('apologiz') ||
    sitLower.includes('sorry') ||
    sitLower.includes('my fault') ||
    sitLower.includes('messed up') ||
    sitLower.includes('screwed up') ||
    sitLower.includes('mistake');

  if (isApology) {
    let goodText = "I want to apologize for what happened earlier. I made a mistake, and I'm really sorry for how it affected you.";
    if (isWarmer) goodText = "I am so sorry for how I handled things earlier. You didn't deserve that, and I truly apologize.";
    if (isShorter) goodText = "I'm genuinely sorry for my mistake earlier. I take full responsibility.";

    let betterText = "I've been thinking about what happened, and I want to apologize sincerely. I reacted poorly and didn't show up with the patience or care you deserve. I take full accountability, and I'm committed to handling things differently moving forward.";
    if (isFirmer || isLessEmotional) {
      betterText = "I want to acknowledge my error directly. I dropped the ball on this, and I apologize for the disruption it caused. Here is what I am doing immediately to rectify the situation.";
    }

    let bestText = "I want to apologize to you sincerely and without making any excuses. Looking back at what happened, my reaction was unfair and caused unnecessary stress for you. I deeply value our relationship, and I want you to know that I take full responsibility for my actions. If you're open to it, I'd love to listen to how this landed for you whenever you feel ready.";

    return {
      situationalInsight: "An authentic apology requires full ownership without defensiveness or explanatory excuses; listening to the impact completes the healing.",
      good: {
        text: goodText,
        whyItWorks: "Offers a clean apology without defending yourself or making excuses.",
      },
      better: {
        text: betterText,
        whyItWorks: "Identifies the specific misstep and pairs remorse with an active commitment to change.",
      },
      best: {
        text: bestText,
        whyItWorks: "Masterful emotional maturity: takes complete accountability, strips away all justifications, and prioritizes hearing the other person's perspective.",
      },
    };
  }

  // 10. SCENARIO: NEEDING SPACE / EMOTIONAL OVERWHELM
  const isNeedingSpace =
    sitLower.includes('space') ||
    sitLower.includes('breathing room') ||
    sitLower.includes('overwhelm') ||
    sitLower.includes('suffocat') ||
    sitLower.includes('step back');

  if (isNeedingSpace) {
    let goodText = "I care about you, but I'm feeling overwhelmed right now and need some quiet time to myself.";
    let betterText = "I really value our connection, but my energy is completely depleted right now. I need to take some space to recharge so I can show up with a clear head. Let's reconnect in a couple of days.";
    let bestText = "You mean a lot to me, which is why I want to be honest: I'm feeling emotionally overloaded right now and need to take some quiet breathing room. This isn't about anything you did—I just need time to reset my own battery. I'll reach out once I've had a chance to rest so we can talk with full presence.";

    return {
      situationalInsight: "Requesting space is most reassuring when you affirm the relationship first and provide clarity on when you will reconnect.",
      good: {
        text: goodText,
        whyItWorks: "Communicates the need for personal space directly and gently.",
      },
      better: {
        text: betterText,
        whyItWorks: "Reassures the other person while specifying a timeline for reconnecting.",
      },
      best: {
        text: bestText,
        whyItWorks: "Eliminates anxiety by clarifying that the need is internal, reassuring love and safety, and setting a confident self-care boundary.",
      },
    };
  }

  // 11. UNIVERSAL HIGH-EQ DYNAMIC RESOLVER
  // When no specific preset matches, generate nuanced, tailored responses based on relationship, objective, and tone.
  // NEVER quote or concatenate the raw situation or use banned clichés.

  if (objLower.includes('boundary')) {
    if (isWorkplace) {
      let g = "I wanted to let you know that I won't be able to accommodate this request right now due to existing priorities.";
      if (isFirmer) g = "I need to decline this request. My current scope and commitments do not allow for taking on additional tasks.";
      let b = "Thank you for reaching out. Given my existing commitments and project milestones, I need to protect my current focus and will have to pass on this. I'm happy to help recommend alternative resources if helpful.";
      let bt = "I appreciate you thinking of me for this. However, to maintain the quality and delivery timelines of my core responsibilities, I have to establish a boundary here and decline. Let's make sure our team's upcoming roadmap aligns on resource allocation so priorities remain balanced.";
      return {
        situationalInsight: "Holding boundaries at work establishes credibility; connecting your boundary to the quality of existing commitments prevents misinterpretation.",
        good: { text: g, whyItWorks: "Delivers a clear, professional decline without hesitation." },
        better: { text: b, whyItWorks: "Protects your focus while offering constructive alternatives." },
        best: { text: bt, whyItWorks: "Demonstrates high professional poise, anchoring your boundary in organizational quality and long-term delivery." },
      };
    } else {
      let g = "I wanted to let you know that I'm not really comfortable with this. Can we do things differently moving forward?";
      if (isFirmer) g = "I need to be upfront with you: this doesn't work for me, and I need to ask you not to do it.";
      if (isWarmer) g = "I wanted to mention this gently: I'm not really comfortable with this, and I'd appreciate if we could adjust.";
      if (isShorter) g = "I'm not comfortable with this, and I wanted to ask you directly to stop.";

      let b = "I wanted to talk about this directly instead of keeping it to myself. When this happens, it puts me in an uncomfortable spot, and I'd really appreciate it if we handled this differently.";
      if (isFirmer) {
        b = "I want to be straightforward with you: this crosses a line for me, and I need you to respect that. Let's make sure we're on the same page moving forward.";
      }
      if (isWarmer) {
        b = "I value our relationship, so I want to be open with you instead of letting things feel weird. This makes me uncomfortable, and I'd love it if we could find a better way to handle it together.";
      }
      if (isMoreNatural) {
        b = "Hey, I wanted to say something directly before this turns into a thing. This doesn't really sit right with me, and I'd appreciate it if we didn't do this going forward.";
      }

      let bt = "I wanted to check in with you directly so we're on the same page. When this happens, it feels uncomfortable for me, and rather than letting it sit unsaid, I wanted to ask you directly to change how we handle this. I appreciate you hearing me out on it.";
      if (isFirmer) {
        bt = "I need to be completely clear about where I stand: this is not something I am okay with, and I need this to stop. I'm addressing it directly because I want mutual respect between us, and I appreciate your understanding.";
      }
      if (isWarmer) {
        bt = "I really value our connection, which is why I want to be honest with you. This has been uncomfortable for me, and I wanted to talk about it openly so there's no friction between us. Could we find a different approach that works for both of us?";
      }
      if (isMoreNatural) {
        bt = "I'd rather just be real with you than let this linger. When this happens, it puts me in an awkward position that I'm not okay with. I'm telling you simply and directly so there's no misunderstanding, and I'd really appreciate your support in cutting it out.";
      }

      return {
        situationalInsight: "Addressing discomfort directly and proportionately prevents friction without turning everyday requests into dramatic ultimatums.",
        good: { text: g, whyItWorks: "Direct and straightforward; states the discomfort without unnecessary drama." },
        better: { text: b, whyItWorks: "Explains the personal impact calmly and asks for a clear adjustment." },
        best: { text: bt, whyItWorks: "Balances honesty, emotional clarity, and mutual respect while keeping the conversation grounded and low-friction." },
      };
    }
  }

  if (objLower.includes('conflict') || objLower.includes('feedback')) {
    if (isWorkplace) {
      let g = "Can we set aside 15 minutes to talk through our recent collaboration? I'd like to make sure we're working together smoothly.";
      let b = "I wanted to check in about how our workflow has been running lately. I noticed a few friction points in our communication, and I'd love to align on how we can collaborate more effectively moving forward.";
      let bt = "I really value our working relationship, which is why I want to bring this up proactively. I've felt some friction in our recent collaboration, and rather than letting it slow us down, I'd like us to sync openly about what's working and what we can adjust. When would be a good time for a constructive conversation?";
      return {
        situationalInsight: "Addressing workplace tension early transforms friction into collaborative alignment before frustration builds.",
        good: { text: g, whyItWorks: "Opens dialogue without putting the colleague immediately on defense." },
        better: { text: b, whyItWorks: "Frames the conversation around shared workflows and future effectiveness." },
        best: { text: bt, whyItWorks: "Combines executive initiative with collaborative safety, inviting mutual ownership of the solution." },
      };
    } else {
      let g = "Can we talk about what happened earlier? It's been bothering me, and I'd really like to clear the air between us.";
      let b = "I care about you too much to hold things inside. I've felt a bit of distance and tension between us lately, and I'd really love for us to sit down and talk through it honestly so we can be on the same page.";
      let bt = "Our relationship is so important to me, and whenever there's unspoken tension between us, it really weighs on me. I want to share how I've been feeling and, more importantly, listen to your perspective too. Can we set aside some quiet time to talk things through with kindness?";
      return {
        situationalInsight: "Resolving personal conflict requires prioritizing connection over being right; creating emotional safety encourages vulnerability.",
        good: { text: g, whyItWorks: "Directly asks to clear the air without accusatory language." },
        better: { text: b, whyItWorks: "Normalizes addressing tension and emphasizes mutual closeness." },
        best: { text: bt, whyItWorks: "Models emotional safety: invites two-way listening, disarms defensiveness, and centers the health of the relationship." },
      };
    }
  }

  // Default Universal Fallback (Grounded, natural, high EQ)
  let goodText = isWorkplace
    ? "I wanted to follow up on this directly so we can align on clear next steps. Let me know your thoughts."
    : "Hey, can we talk for a minute? I wanted to share something on my mind so we're on the same page.";

  let betterText = isWorkplace
    ? "I appreciate your partnership on this. To ensure we move forward effectively and without any friction, I wanted to discuss how we handle this together. When would be a good window to connect?"
    : "I value our relationship, which is why I prefer being open rather than letting things sit unsaid. I'd love to talk through this calmly so we understand each other.";

  let bestText = isWorkplace
    ? "I value our collaboration and want to make sure we're operating with complete mutual clarity. I've given this some thoughtful consideration and would love to review the best path forward together. When would be a convenient time for us to sync briefly?"
    : "Our relationship matters to me, and whenever something feels off or unaddressed, I believe in talking through it with honesty and warmth. I want to share my thoughts and make sure I'm hearing yours as well. When would be a calm time for us to chat?";

  if (isFirmer) {
    goodText = isWorkplace
      ? "I need to share where I stand on this so we have clear expectations. Let's make sure we're in agreement before taking next steps."
      : "I need to be completely honest with you about where I stand on this. I hope you can hear me out.";
    betterText = isWorkplace
      ? "To keep our deliverables on track and protect project standards, I need to establish a clear expectation on this matter. Let's ensure this is how we operate going forward."
      : "I value our relationship, but I need to be straightforward about what works for me and what doesn't. Setting this expectation is important for us to stay solid.";
    bestText = isWorkplace
      ? "To ensure our team operates with integrity and consistency, I need to be unambiguous about our standards here. I appreciate your understanding and commitment to keeping our deliverables aligned."
      : "Because I respect you and our relationship, I have to be completely real with you: this is a firm line for me. I'm sharing it clearly so there's no confusion, and I appreciate your understanding.";
  }

  if (isWarmer) {
    goodText = isWorkplace
      ? "Thank you so much for your support on this. I'd love to sync briefly to make sure we're both comfortable with the plan."
      : "I'm grateful for our relationship, and I just wanted to check in with you warmly about how things are going.";
    betterText = isWorkplace
      ? "I really appreciate working with you and value your insights. I wanted to check in so we can approach this together in a way that feels supportive and productive for both of us."
      : "Our friendship means a lot to me, and I always want to make sure you know that. I wanted to share what's on my mind so we can stay close and connected.";
    bestText = isWorkplace
      ? "I have so much respect for your work and our partnership. I wanted to touch base so we can collaborate on this with complete mutual care and focus. Thank you for always being such a thoughtful colleague."
      : "Our friendship is something I really cherish. I want us to always have an open, comfortable space where we can talk about anything. I'm here for you and wanted to share this with honesty and care.";
  }

  return {
    situationalInsight: "Clear, honest communication delivered with grounded emotional presence prevents misunderstandings before they grow.",
    good: {
      text: goodText,
      whyItWorks: "Direct and straightforward; initiates conversation with clarity.",
    },
    better: {
      text: betterText,
      whyItWorks: "Balances personal clarity with appreciation, creating an approachable and collaborative tone.",
    },
    best: {
      text: bestText,
      whyItWorks: "High emotional intelligence: affirms mutual trust, removes defensive posturing, and opens the door for genuine connection.",
    },
  };
}

// Start server
async function startServer() {
  const isDev = process.env.NODE_ENV !== 'production';

  if (isDev) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const server = app.listen(PORT, HOST, () => {
    console.log(`Ask Jordi Johnny server running on http://${HOST}:${PORT}`);
  });

  server.on('error', (err) => {
    console.error('Server error on listen:', err);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
