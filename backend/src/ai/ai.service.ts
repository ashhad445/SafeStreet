import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { IncidentCategory, Department, Priority } from '@prisma/client';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ClassificationResult {
  category: IncidentCategory;
  department: Department;
  priority: Priority;
  rationale: string;
  confidence: number; // 0–1
}

export interface DuplicateResult {
  isDuplicate: boolean;
  score: number; // 0–1
  matchedIncidentId: string | null;
  reasoning: string;
}

export interface ResponseDraftResult {
  message: string;
  tone: string;
}

// ── Gemini AI Service ─────────────────────────────────────────────────────────

@Injectable()
export class AIService {
  private readonly logger = new Logger(AIService.name);
  private readonly genAI: GoogleGenerativeAI;
  private readonly modelName: string;

  constructor(private config: ConfigService) {
    this.genAI = new GoogleGenerativeAI(config.get('GEMINI_API_KEY')!);
    this.modelName = config.get('GEMINI_MODEL') ?? 'gemini-1.5-flash';
  }

  // ── Private helpers ─────────────────────────────────────────────────────────

  private async generate(prompt: string): Promise<string> {
    const model = this.genAI.getGenerativeModel({ model: this.modelName });
    const result = await model.generateContent(prompt);
    return result.response.text().trim();
  }

  /** Extract JSON from a model response that may wrap it in ```json ... ``` */
  private parseJSON<T>(raw: string): T {
    const cleaned = raw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned) as T;
  }

  // ── AI Feature 1: Incident Classifier ──────────────────────────────────────

  async classifyIncident(
    title: string,
    description: string,
    latitude: number,
    longitude: number,
  ): Promise<ClassificationResult> {
    const prompt = `You are an AI assistant for a smart city incident management system (SafeStreet) in Al Rashid Municipality.

Analyse the following infrastructure incident report and classify it.

INCIDENT:
Title: "${title}"
Description: "${description}"
Location: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}

INSTRUCTIONS:
- Choose exactly ONE category from: POTHOLE, DAMAGED_ROAD, BROKEN_LIGHT, ILLEGAL_DUMPING, FLOODING, PARK_DAMAGE, OTHER
- Choose exactly ONE department from: ROADS, LIGHTING, SANITATION, PARKS, DRAINAGE, GENERAL
- Choose exactly ONE priority from: CRITICAL, HIGH, STANDARD
  - CRITICAL: immediate safety risk (e.g. open manhole, major flooding)
  - HIGH: significant hazard or infrastructure failure
  - STANDARD: cosmetic or minor issues
- Provide a ONE sentence rationale (max 20 words)
- Provide a confidence score 0.0–1.0

Respond ONLY with valid JSON in this exact shape:
{
  "category": "POTHOLE",
  "department": "ROADS",
  "priority": "HIGH",
  "rationale": "Deep pothole poses vehicle damage risk on high-traffic road.",
  "confidence": 0.92
}`;

    try {
      const raw = await this.generate(prompt);
      const parsed = this.parseJSON<ClassificationResult>(raw);

      // Validate enum values
      const validCategories = ['POTHOLE','DAMAGED_ROAD','BROKEN_LIGHT','ILLEGAL_DUMPING','FLOODING','PARK_DAMAGE','OTHER'];
      const validDepts      = ['ROADS','LIGHTING','SANITATION','PARKS','DRAINAGE','GENERAL'];
      const validPriorities = ['CRITICAL','HIGH','STANDARD'];

      if (!validCategories.includes(parsed.category)) parsed.category = 'OTHER' as IncidentCategory;
      if (!validDepts.includes(parsed.department))     parsed.department = 'GENERAL' as Department;
      if (!validPriorities.includes(parsed.priority))  parsed.priority = 'STANDARD' as Priority;
      if (typeof parsed.confidence !== 'number')       parsed.confidence = 0.5;

      return parsed;
    } catch (err) {
      this.logger.warn(`Classification failed: ${err}. Using fallback.`);
      // Fallback: simple keyword match
      return this.fallbackClassify(title, description);
    }
  }

  private fallbackClassify(title: string, desc: string): ClassificationResult {
    const text = `${title} ${desc}`.toLowerCase();
    let category: IncidentCategory = 'OTHER';
    let department: Department = 'GENERAL';
    let priority: Priority = 'STANDARD';

    if (text.includes('pothole'))                                { category = 'POTHOLE'; department = 'ROADS'; }
    else if (text.includes('road') || text.includes('crack'))   { category = 'DAMAGED_ROAD'; department = 'ROADS'; }
    else if (text.includes('light') || text.includes('lamp'))   { category = 'BROKEN_LIGHT'; department = 'LIGHTING'; }
    else if (text.includes('dump') || text.includes('waste'))   { category = 'ILLEGAL_DUMPING'; department = 'SANITATION'; }
    else if (text.includes('flood') || text.includes('water'))  { category = 'FLOODING'; department = 'DRAINAGE'; }
    else if (text.includes('park') || text.includes('tree'))    { category = 'PARK_DAMAGE'; department = 'PARKS'; }

    if (text.includes('danger') || text.includes('urgent') || text.includes('emergency')) priority = 'CRITICAL';
    else if (text.includes('major') || text.includes('severe') || text.includes('broken')) priority = 'HIGH';

    return {
      category, department, priority,
      rationale: 'Classified using keyword fallback (AI unavailable).',
      confidence: 0.4,
    };
  }

  // ── AI Feature 2: Duplicate Detector ───────────────────────────────────────

  async detectDuplicate(
    newTitle: string,
    newDesc: string,
    newLat: number,
    newLng: number,
    nearby: { id: string; title: string; description: string; latitude: number; longitude: number; status: string }[],
  ): Promise<DuplicateResult> {
    if (nearby.length === 0) {
      return { isDuplicate: false, score: 0, matchedIncidentId: null, reasoning: 'No nearby incidents found.' };
    }

    const nearbyList = nearby
      .map((n, i) => `[${i + 1}] ID: ${n.id}\n  Title: "${n.title}"\n  Desc: "${n.description.slice(0, 120)}"\n  Status: ${n.status}`)
      .join('\n\n');

    const prompt = `You are a duplicate-detection AI for SafeStreet incident management.

A citizen is submitting a NEW incident report. Check if it's a duplicate of any EXISTING open incidents nearby.

NEW INCIDENT:
Title: "${newTitle}"
Description: "${newDesc}"
Location: ${newLat.toFixed(5)}, ${newLng.toFixed(5)}

NEARBY EXISTING INCIDENTS (within 50 metres, same category):
${nearbyList}

TASK:
- Determine if the new incident is a duplicate of one of the existing incidents.
- A duplicate means essentially the SAME physical issue, same location, already being tracked.
- Score 0.0 = definitely NOT a duplicate; 1.0 = definitely IS a duplicate.
- If score >= 0.75 it will be flagged as a duplicate.
- If multiple matches, pick the best one.

Respond ONLY with valid JSON:
{
  "isDuplicate": true,
  "score": 0.88,
  "matchedIncidentId": "uuid-of-best-match",
  "reasoning": "One sentence explanation."
}`;

    try {
      const raw = await this.generate(prompt);
      const parsed = this.parseJSON<DuplicateResult>(raw);
      parsed.isDuplicate = parsed.score >= 0.75;
      return parsed;
    } catch (err) {
      this.logger.warn(`Duplicate detection failed: ${err}. Falling back to proximity flag.`);
      // Fallback: flag if any nearby exist
      return {
        isDuplicate: false, // don't auto-block, just warn
        score: 0.5,
        matchedIncidentId: nearby[0]?.id ?? null,
        reasoning: 'AI unavailable — nearby incidents flagged for manual review.',
      };
    }
  }

  // ── AI Feature 3: Citizen Response Drafter ─────────────────────────────────

  async draftResolutionMessage(
    incidentType: string,
    resolutionNotes: string,
    daysOpen: number,
    citizenName?: string,
  ): Promise<ResponseDraftResult> {
    const prompt = `You are a professional municipal communications officer for Al Rashid Municipality (SafeStreet).

Draft a SHORT, empathetic message to a citizen whose infrastructure report has been RESOLVED.

CONTEXT:
- Incident type: ${incidentType}
- Resolution notes from field worker: "${resolutionNotes}"
- Days the issue was open: ${daysOpen}
- Citizen name: ${citizenName ?? 'Valued Resident'}

REQUIREMENTS:
- 3–4 sentences maximum
- Professional but warm and human
- Acknowledge any delay if open more than 5 days
- Confirm what was done (paraphrase the resolution notes naturally)
- Thank them for reporting
- Do NOT use generic templates or excessive formality

Respond ONLY with valid JSON:
{
  "message": "The full 3-4 sentence message here.",
  "tone": "empathetic"
}`;

    try {
      const raw = await this.generate(prompt);
      return this.parseJSON<ResponseDraftResult>(raw);
    } catch (err) {
      this.logger.warn(`Response drafting failed: ${err}. Using template fallback.`);
      const delay = daysOpen > 5 ? ` We apologise for the ${daysOpen}-day response time.` : '';
      return {
        message: `Dear ${citizenName ?? 'Resident'}, thank you for reporting the ${incidentType.toLowerCase()} issue in your area.${delay} Our team has completed the necessary repairs: ${resolutionNotes}. We appreciate your help in keeping Al Rashid safe and well-maintained.`,
        tone: 'template-fallback',
      };
    }
  }
}
