/**
 * SparkAI — TechSpark's Intelligent Learning Roadmap Generator
 * Core AI Service & OpenRouter Integration
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Built-in zero-dependency .env loader
function loadEnv() {
  const envCandidates = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(__dirname, '..', '.env')
  ];

  for (const envPath of envCandidates) {
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf8');
      content.split(/\r?\n/).forEach(line => {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
          const idx = trimmed.indexOf('=');
          const key = trimmed.slice(0, idx).trim();
          let val = trimmed.slice(idx + 1).trim();
          if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
            val = val.slice(1, -1);
          }
          if (!process.env[key]) {
            process.env[key] = val;
          }
        }
      });
      break;
    }
  }
}

loadEnv();

// Verified Educational Resources Directory (curated authentic platforms)
const VERIFIED_RESOURCES = {
  python: [
    { title: "Official Python Documentation", url: "https://docs.python.org/3/", type: "Documentation" },
    { title: "Python for Everybody (FreeCodeCamp)", url: "https://www.freecodecamp.org/news/python-for-everybody/", type: "Course" },
    { title: "Real Python Tutorials", url: "https://realpython.com/", type: "Interactive" }
  ],
  javascript: [
    { title: "MDN Web Docs — JavaScript", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript", type: "Documentation" },
    { title: "JavaScript.info — The Modern JS Tutorial", url: "https://javascript.info/", type: "Interactive" }
  ],
  machine_learning: [
    { title: "Scikit-Learn Official User Guide", url: "https://scikit-learn.org/stable/user_guide.html", type: "Documentation" },
    { title: "Google Machine Learning Crash Course", url: "https://developers.google.com/machine-learning/crash-course", type: "Course" },
    { title: "Fast.ai — Practical Deep Learning", url: "https://course.fast.ai/", type: "Course" }
  ],
  deep_learning: [
    { title: "PyTorch Official Tutorials", url: "https://pytorch.org/tutorials/", type: "Documentation" },
    { title: "TensorFlow Guide", url: "https://www.tensorflow.org/guide", type: "Documentation" },
    { title: "DeepLearning.AI Short Courses", url: "https://www.deeplearning.ai/short-courses/", type: "Course" }
  ],
  web_development: [
    { title: "MDN Web Docs", url: "https://developer.mozilla.org/", type: "Documentation" },
    { title: "The Odin Project", url: "https://www.theodinproject.com/", type: "Curriculum" },
    { title: "Frontend Masters Guides", url: "https://frontendmasters.com/guides/", type: "Reference" }
  ],
  cybersecurity: [
    { title: "OWASP Top Ten Security Risks", url: "https://owasp.org/www-project-top-ten/", type: "Documentation" },
    { title: "PortSwigger Web Security Academy", url: "https://portswigger.net/web-security", type: "Interactive" },
    { title: "OverTheWire Wargames", url: "https://overthewire.org/wargames/", type: "Practice" }
  ],
  algorithms: [
    { title: "Visualgo — Visualising Data Structures", url: "https://visualgo.net/en", type: "Interactive" },
    { title: "NeetCode Roadmap & Practice", url: "https://neetcode.io/roadmap", type: "Practice" },
    { title: "GeeksforGeeks DSA Guide", url: "https://www.geeksforgeeks.org/learn-data-structures-and-algorithms/", type: "Reference" }
  ],
  cloud_devops: [
    { title: "Docker Official Documentation", url: "https://docs.docker.com/get-started/", type: "Documentation" },
    { title: "Kubernetes Basics Tutorial", url: "https://kubernetes.io/docs/tutorials/kubernetes-basics/", type: "Documentation" },
    { title: "Roadmap.sh — DevOps", url: "https://roadmap.sh/devops", type: "Reference" }
  ]
};

function getCuratedResourcesForTopic(topicTitle, phaseTitle) {
  const combined = (topicTitle + " " + phaseTitle).toLowerCase();
  const matched = [];

  if (combined.includes("python")) matched.push(...VERIFIED_RESOURCES.python);
  if (combined.includes("deep learning") || combined.includes("neural") || combined.includes("pytorch") || combined.includes("tensor")) {
    matched.push(...VERIFIED_RESOURCES.deep_learning);
  } else if (combined.includes("machine learning") || combined.includes("ml") || combined.includes("scikit") || combined.includes("model")) {
    matched.push(...VERIFIED_RESOURCES.machine_learning);
  }
  if (combined.includes("javascript") || combined.includes("react") || combined.includes("frontend") || combined.includes("web") || combined.includes("html") || combined.includes("css")) {
    matched.push(...VERIFIED_RESOURCES.web_development);
  }
  if (combined.includes("security") || combined.includes("cyber") || combined.includes("hack") || combined.includes("owasp")) {
    matched.push(...VERIFIED_RESOURCES.cybersecurity);
  }
  if (combined.includes("data structure") || combined.includes("algorithm") || combined.includes("dsa") || combined.includes("leetcode")) {
    matched.push(...VERIFIED_RESOURCES.algorithms);
  }
  if (combined.includes("docker") || combined.includes("devops") || combined.includes("cloud") || combined.includes("kubernetes") || combined.includes("deployment")) {
    matched.push(...VERIFIED_RESOURCES.cloud_devops);
  }

  // Deduplicate by URL
  const seen = new Set();
  const unique = [];
  for (const item of matched) {
    if (!seen.has(item.url)) {
      seen.add(item.url);
      unique.push(item);
    }
  }
  return unique.slice(0, 3);
}

export class SparkAIService {
  constructor() {
    this.apiKey = process.env.AI_API_KEY || '';
    this.baseUrl = (process.env.AI_BASE_URL || 'https://openrouter.ai/api/v1').replace(/\/$/, '');
    this.primaryModel = process.env.AI_MODEL || 'nvidia/nemotron-3-ultra-550b-a55b:free';
    this.fallbackModel = process.env.AI_FALLBACK_MODEL || 'nvidia/nemotron-3.5-lightning:free';
  }

  isConfigured() {
    return Boolean(this.apiKey && this.apiKey.startsWith('sk-'));
  }

  getHealth() {
    return {
      status: this.isConfigured() ? 'ready' : 'missing_api_key',
      provider: 'OpenRouter',
      primaryModel: this.primaryModel,
      fallbackModel: this.fallbackModel,
      baseUrl: this.baseUrl
    };
  }

  /**
   * Safe parser for LLM JSON output.
   * Strips markdown backticks, extracts JSON blocks, and fixes common syntax issues.
   */
  cleanAndParseJSON(rawText) {
    if (!rawText || typeof rawText !== 'string') {
      throw new Error('Empty response from AI model');
    }

    let cleaned = rawText.trim();

    // 1. Extract content from ```json ... ``` or ``` ... ```
    const codeBlockMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (codeBlockMatch && codeBlockMatch[1]) {
      cleaned = codeBlockMatch[1].trim();
    }

    // 2. Find outer curly braces { ... }
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      cleaned = cleaned.substring(firstBrace, lastBrace + 1);
    }

    // 3. Remove trailing commas before closing braces/brackets
    cleaned = cleaned.replace(/,\s*([}\]])/g, '$1');

    return JSON.parse(cleaned);
  }

  /**
   * Generate a comprehensive, personalized learning roadmap
   */
  async generateRoadmap({
    topic,
    level = 'Beginner',
    goal = 'Career preparation',
    dailyTime = '2 hours',
    priorKnowledge = 'None',
    timeframe = 'Flexible'
  }) {
    if (!this.isConfigured()) {
      throw new Error('AI_API_KEY is not configured on the server. Please add your API key to .env');
    }

    const systemPrompt = `You are SparkAI, the intelligent learning architect of TechSpark.
Your role is to transform a student's interest into a rigorous, personalized, actionable learning roadmap.

GUIDELINES:
1. Divide the learning path into 4 to 5 logical, prerequisite-ordered phases (e.g., Foundations, Core Concepts, Applied Tools, Real-World Capstone).
2. Clearly explain WHY each phase is necessary and what practical ability it confers.
3. Every phase MUST have 2 to 4 focused topics with estimated study times, difficulty tags, and specific hands-on tasks.
4. Every phase MUST feature an applied mini-project or capstone deliverable that tests practical mastery.
5. Calibrate the pace realistically based on the student's daily study time: "${dailyTime}" and current level: "${level}".
6. Highlight essential skills and practical application.
7. Provide a clear, actionable "nextStep" telling the student exactly where and how to start today.
8. CRITICAL: Keep descriptions punchy (1-2 sentences) so the entire JSON finishes completely within limits.

STRICT REQUIREMENT: You MUST respond with ONLY a valid, parseable JSON object matching this exact schema. Do NOT include introductory text or markdown formatting outside the JSON object.

JSON SCHEMA:
{
  "title": "string (Compelling roadmap title, e.g. 'Mastering Full-Stack AI Engineering')",
  "description": "string (Inspiring 2-sentence overview personalized to the student's background and goal)",
  "startingLevel": "${level}",
  "targetLevel": "Advanced / Job-Ready",
  "estimatedDuration": "string (e.g. '6-8 months')",
  "dailyStudyTime": "${dailyTime}",
  "primaryGoal": "${goal}",
  "phases": [
    {
      "id": "phase-1",
      "number": 1,
      "title": "string (Phase name)",
      "description": "string (Why this phase matters and what you unlock)",
      "duration": "string (e.g. '4 weeks')",
      "topics": [
        {
          "id": "topic-1-1",
          "title": "string (Topic title)",
          "description": "string (What you will understand)",
          "estimatedTime": "string (e.g. '4 days')",
          "difficulty": "Beginner | Intermediate | Advanced",
          "tasks": [
            "string (Actionable task 1)",
            "string (Actionable task 2)"
          ]
        }
      ],
      "project": {
        "title": "string (Applied project name)",
        "description": "string (What the student will build to prove mastery)"
      }
    }
  ],
  "nextStep": "string (Immediate first action for the student, e.g. 'Enroll in Python fundamentals and write your first 5 functions today')"
}`;

    const userPrompt = `Generate a personalized learning roadmap for:
- Subject / Target Role: "${topic}"
- Current Skill Level: "${level}"
- Student's Primary Goal: "${goal}"
- Daily Dedicated Study Time: "${dailyTime}"
- Existing Knowledge / Known Languages: "${priorKnowledge}"
- Target Timeline: "${timeframe}"

Remember: Respond ONLY with the valid JSON object.`;

    let rawResponse = null;
    let usedModel = this.primaryModel;

    try {
      rawResponse = await this._callLLM(usedModel, systemPrompt, userPrompt, { jsonMode: true });
    } catch (primaryErr) {
      console.warn(`[SparkAI] Primary model ${usedModel} failed (${primaryErr.message}). Attempting fallback to ${this.fallbackModel}...`);
      usedModel = this.fallbackModel;
      rawResponse = await this._callLLM(usedModel, systemPrompt, userPrompt, { jsonMode: true });
    }

    // Parse and validate JSON
    let roadmapData;
    try {
      roadmapData = this.cleanAndParseJSON(rawResponse);
    } catch (parseErr) {
      console.error('[SparkAI] JSON parse failed on response. Attempting repair...', parseErr.message);
      // Attempt repair prompt
      const repairPrompt = `The previous JSON response had a syntax error. Here is the text:
${rawResponse.slice(0, 1500)}

Please return this exact roadmap as 100% valid, parseable JSON with NO markdown formatting or wrapping outside the JSON.`;
      const repaired = await this._callLLM(usedModel, "You are a JSON repair bot. Return only valid JSON.", repairPrompt);
      roadmapData = this.cleanAndParseJSON(repaired);
    }

    // Validate minimum structural fields
    if (!roadmapData.title || !Array.isArray(roadmapData.phases) || roadmapData.phases.length === 0) {
      throw new Error('AI returned an incomplete roadmap structure');
    }

    // Attach curated verified educational resources to topics
    roadmapData.phases.forEach((phase, pIdx) => {
      phase.id = phase.id || `phase-${pIdx + 1}`;
      phase.number = phase.number || pIdx + 1;
      if (Array.isArray(phase.topics)) {
        phase.topics.forEach((topicItem, tIdx) => {
          topicItem.id = topicItem.id || `topic-${pIdx + 1}-${tIdx + 1}`;
          topicItem.completed = false;
          // Curate authentic documentation & interactive resources
          const resources = getCuratedResourcesForTopic(topicItem.title, phase.title);
          topicItem.resources = resources;
        });
      }
    });

    // Metadata
    roadmapData.generatedAt = new Date().toISOString();
    roadmapData.modelUsed = usedModel;
    roadmapData.id = `spark_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    return roadmapData;
  }

  /**
   * Interactive conversational mentor for a student's active roadmap
   */
  async chatWithMentor({
    message,
    roadmapContext,
    conversationHistory = []
  }) {
    if (!this.isConfigured()) {
      throw new Error('AI_API_KEY is not configured on the server');
    }

    const contextSnippet = roadmapContext ? `
ACTIVE STUDENT ROADMAP:
- Title: "${roadmapContext.title || 'Custom Track'}"
- Current Target: "${roadmapContext.primaryGoal || 'Skill Mastery'}"
- Total Phases: ${roadmapContext.phases ? roadmapContext.phases.length : 0}
- Current Focus / Next Step: "${roadmapContext.nextStep || 'In progress'}"
` : 'No specific active roadmap selected yet.';

    const systemPrompt = `You are SparkAI, TechSpark's dedicated, warm, and expert learning mentor.
You are helping an engineering student navigate their customized learning roadmap.

${contextSnippet}

MENTOR PRINCIPLES:
1. Be encouraging, clear, and pedagogically sound.
2. Explain difficult computer science and engineering concepts using clean analogies and intuitive language.
3. If the student asks for practice, provide 2-3 focused coding problems or thought experiments.
4. If the student asks about pacing, adapt advice to their daily time constraints.
5. Keep answers structured with clear bullet points, code snippets where helpful, and concise explanations.
6. Always tie concepts back to why they matter in the student's broader roadmap journey.`;

    // Limit conversation history to last 6 messages to stay fast and avoid token bloat
    const messages = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory.slice(-6).map(m => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: String(m.content).slice(0, 1000)
      })),
      { role: 'user', content: String(message).slice(0, 1200) }
    ];

    let usedModel = this.primaryModel;
    let reply = '';

    try {
      reply = await this._callLLMMessages(usedModel, messages);
    } catch (err) {
      console.warn(`[SparkAI Chat] Model ${usedModel} failed, trying fallback...`, err.message);
      usedModel = this.fallbackModel;
      reply = await this._callLLMMessages(usedModel, messages);
    }

    return {
      reply,
      modelUsed: usedModel,
      timestamp: new Date().toISOString()
    };
  }

  async _callLLM(model, systemPrompt, userPrompt, options = {}) {
    return this._callLLMMessages(model, [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ], options);
  }

  async _callLLMMessages(model, messages, options = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 90000); // 90s safety timeout for large models

    const requestBody = {
      model,
      messages,
      temperature: options.temperature || 0.3,
      max_tokens: options.maxTokens || 3200
    };

    if (options.jsonMode) {
      requestBody.response_format = { type: 'json_object' };
    }

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://techspark.app',
          'X-Title': 'TechSpark SparkAI'
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`OpenRouter API error ${response.status}: ${errorBody.slice(0, 200)}`);
      }

      const data = await response.json();
      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error('Malformed completion object returned by AI provider');
      }

      return data.choices[0].message.content;
    } finally {
      clearTimeout(timeout);
    }
  }
}

export const sparkAIService = new SparkAIService();
export default sparkAIService;
