import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { initializeApp as initializeAdminApp, getApps as getAdminApps, getApp as getAdminApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load Firebase projectId safely for ID token verification (requires zero IAM)
let firebaseProjectId = process.env.FIREBASE_PROJECT_ID || '';
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const rawCfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
    if (rawCfg?.projectId && rawCfg.projectId !== 'remixed-project-id') {
      firebaseProjectId = rawCfg.projectId;
    }
  }
} catch (err) {
  console.warn('Could not read firebase-applet-config.json on server:', err);
}

const adminApp = firebaseProjectId
  ? getAdminApps().length
    ? getAdminApp()
    : initializeAdminApp({ projectId: firebaseProjectId })
  : null;

interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    emailVerified?: boolean;
  };
}

async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  if (!adminApp) {
    return res.status(503).json({
      error: 'Authentication verifier is not configured on the server.',
    });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Authentication required. Please sign in with your Google workspace account.',
    });
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 8192) {
    return res.status(401).json({ error: 'Invalid authentication token.' });
  }

  try {
    const decoded = await getAdminAuth(adminApp).verifyIdToken(idToken);
    if (!decoded.email_verified) {
      return res.status(403).json({
        error: 'Verified email required to access AI production services.',
      });
    }
    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: decoded.email_verified,
    };
    return next();
  } catch (err) {
    return res.status(401).json({
      error: 'Your session expired or token is invalid. Please sign in again.',
    });
  }
}

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);
const isProd = process.env.NODE_ENV === 'production';

app.use(express.json({ limit: '2mb' }));

// Helper to initialize Google GenAI SDK
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Public SaaS Healthcheck Endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'event-production-studio-saas',
    authConfigured: Boolean(adminApp),
    timestamp: new Date().toISOString(),
  });
});

// AI Proposal Generation Endpoint using Thinking Mode with gemini-4-argon
app.post(
  '/api/generate-proposal',
  requireFirebaseAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { project, promptInstruction } = req.body || {};
      if (!project || typeof project !== 'object' || typeof project.name !== 'string') {
        return res.status(400).json({ error: 'Valid project payload is required.' });
      }
      if (promptInstruction && (typeof promptInstruction !== 'string' || promptInstruction.length > 1500)) {
        return res.status(400).json({ error: 'Prompt instruction must be a string under 1,500 characters.' });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(500).json({
          error: 'GEMINI_API_KEY is not configured on the server. Please check Settings > Secrets.',
        });
      }

      const systemInstruction = `You are a world-class Corporate Audio-Visual (AV) Production Director and Senior Technical Producer at "${String(project.companyInfo?.companyName || 'In The Wind AV').slice(0, 120)}".
You write authoritative, impeccably structured, client-winning live event production proposals.
The tone is polished, executive, reassuring, highly technically competent, and transparent.

Your output must be structured cleanly with the following required sections:
1. LETTER OF INTENT (LOI): Addressed to client/planner, formal commitment, dates, location.
2. EXECUTIVE SUMMARY: Event vision, production objectives, turnkey technology overview, risk mitigation.
3. INTRODUCTION, COMPANY QUALIFICATIONS & REFERENCES: Company history, production capabilities, certifications, industry safety standards, verified client references.
4. TECHNICAL PROPOSAL & SCOPE OF WORK:
   - Audio Engineering & Wireless Frequency Coordination
   - Video Systems, Switching & Display (LED / Laser Projection)
   - Theatrical & Intelligent Lighting Design
   - Staging, Rigging Safety & Power Distribution
   - Technical Crew Matrix & Run-of-Show / Load-In Timeline
5. CONCLUSION: Quality guarantee, dedicated onsite producer promise, next steps.
6. APPENDIX: FINAL COST PROPOSAL & INVESTMENT SCHEDULE:
   - Itemized financial schedule (Equipment, Labor + Burden, Logistics/Travel/Trucking)
   - Commissions structure (Venue & Meeting Planner)
   - State Tax calculation
   - Total Gross Investment & Payment Milestones
   - Terms, Rider & Acceptance Signature Block

Incorporate specific numbers, venue details, and equipment sourcing insights from the provided project data.`;

      const projectDataSummary = JSON.stringify(
        {
          eventName: String(project.name).slice(0, 200),
          clientName: String(project.clientName || '').slice(0, 120),
          clientCompany: String(project.clientCompany || '').slice(0, 160),
          clientEmail: String(project.clientEmail || '').slice(0, 200),
          meetingPlanner: String(project.meetingPlanner || '').slice(0, 160),
          venueName: String(project.venueName || '').slice(0, 200),
          eventCity: String(project.city || '').slice(0, 100),
          eventState: String(project.state || '').slice(0, 10),
          eventDates: `${project.startDate} to ${project.endDate} (${project.showDays} show days, ${project.loadInDays} load-in/rehearsal days)`,
          attendeeCount: Number(project.attendeeCount || 0),
          equipmentLineItemsCount: Array.isArray(project.equipment) ? project.equipment.length : 0,
          equipmentCategories: Array.isArray(project.equipment)
            ? project.equipment.slice(0, 80).map((e: any) => ({
                name: e.name,
                category: e.category,
                sourcing: e.sourcing,
                quantity: e.quantity,
                clientRate: e.clientDailyRate,
              }))
            : [],
          laborCrew: Array.isArray(project.labor)
            ? project.labor.slice(0, 50).map((l: any) => ({
                role: l.role,
                type: l.type,
                days: l.days,
                rate: l.baseRate,
                clientBillRate: l.clientBillRate,
              }))
            : [],
          travelAndLogistics: project.travel,
          financialSummary: project.financialSummary,
          companyInfo: project.companyInfo,
        },
        null,
        2
      );

      const userPrompt = `Please generate a comprehensive, ready-to-present Event Production & AV Proposal for the following project:
${projectDataSummary}

${promptInstruction ? `Special client instructions to prioritize: "${promptInstruction}"` : ''}

Format with elegant Markdown headings, clean bullet points, and realistic professional technical language.`;

      let generatedText = '';
      let usedModel = 'gemini-4-argon';

      try {
        const response = await ai.models.generateContent({
          model: 'gemini-4-argon',
          contents: userPrompt,
          config: {
            systemInstruction,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.HIGH,
            },
          },
        });
        generatedText = response.text || '';
      } catch (argonError: any) {
        console.warn('gemini-4-argon call failed, falling back to gemini-3.8-flash:', argonError?.message);
        usedModel = 'gemini-3.8-flash';
        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: userPrompt,
          config: {
            systemInstruction,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.HIGH,
            },
          },
        });
        generatedText = response.text || '';
      }

      return res.json({
        success: true,
        proposalText: generatedText,
        modelUsed: usedModel,
      });
    } catch (error: any) {
      console.error('Error generating proposal:', error);
      return res.status(500).json({
        error: 'Failed to generate proposal using AI service.',
      });
    }
  }
);

// AI Advisor & Optimization Endpoint
app.post(
  '/api/ai-assist',
  requireFirebaseAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { action, project, query } = req.body || {};
      if (!project || typeof project !== 'object' || typeof project.name !== 'string') {
        return res.status(400).json({ error: 'Valid project payload is required.' });
      }
      if (query && (typeof query !== 'string' || query.length > 3000)) {
        return res.status(400).json({ error: 'Query must be under 3,000 characters.' });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      }

      const systemInstruction = `You are a veteran Chief Technology Officer (CTO) & Production Accountant for live event production and staging companies.
You specialize in gear capital expenditure (CapEx) vs sub-rental OpEx analysis, W-2 payroll burden management, cross-state travel logistics, and client negotiations. Provide clear, direct, actionable numerical and tactical advice.`;

      let userPrompt = '';
      if (action === 'optimize-sourcing') {
        userPrompt = `Analyze our equipment list for the event "${String(project.name).slice(0, 200)}" in ${project.city}, ${project.state}.
Review the items marked as 'rent', 'buy', and 'inventory'.
Equipment list: ${JSON.stringify((project.equipment || []).slice(0, 80), null, 2)}
Overall financial target: Gross Revenue $${project.financialSummary?.subtotalBeforeTax || 0}, Target Margin: ${project.targetMargin || 35}%.
Advise on:
1. Which items are best to sub-rent vs buy vs pull from inventory based on depreciation and re-rentability.
2. Direct cash-flow and profit margin impact.
3. Breakeven show count for any suggested purchases.`;
      } else if (action === 'labor-audit') {
        userPrompt = `Review the labor crewing and payroll burden strategy for "${String(project.name).slice(0, 200)}" in ${project.state}.
Crew matrix: ${JSON.stringify((project.labor || []).slice(0, 50), null, 2)}
Travel & Trucking: ${JSON.stringify(project.travel || {}, null, 2)}
Assess W-2 vs 1099 classification risks under state regulations, overtime exposure for 10-14hr show days, travel day rates, per diem compliance, and recommend how to optimize crew cost while retaining top talent.`;
      } else {
        userPrompt = `The user asked the following question about event project "${String(project.name).slice(0, 200)}":
"${String(query || 'Provide margin optimization advice.')}"
Project summary: ${JSON.stringify(project.financialSummary || {}, null, 2)}
Provide expert, production-tested recommendations.`;
      }

      let resultText = '';
      let modelUsed = 'gemini-4-argon';

      try {
        const response = await ai.models.generateContent({
          model: 'gemini-4-argon',
          contents: userPrompt,
          config: {
            systemInstruction,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.HIGH,
            },
          },
        });
        resultText = response.text || '';
      } catch (err: any) {
        console.warn('gemini-4-argon assist failed, fallback to gemini-3.8-flash:', err?.message);
        modelUsed = 'gemini-3.8-flash';
        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: userPrompt,
          config: {
            systemInstruction,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.HIGH,
            },
          },
        });
        resultText = response.text || '';
      }

      return res.json({
        success: true,
        answer: resultText,
        modelUsed,
      });
    } catch (error: any) {
      console.error('Error in AI assist:', error);
      return res.status(500).json({ error: 'AI assist request failed.' });
    }
  }
);

// Setup Vite Dev Server or Production Static Serving
async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Production AV SaaS server running on port ${PORT} [${isProd ? 'production' : 'development'}]`);
  });
}

startServer();
