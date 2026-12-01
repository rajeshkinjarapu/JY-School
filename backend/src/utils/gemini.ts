import { GoogleGenAI } from '@google/genai';
import fs from 'fs';

// Split comma/newline/semicolon-separated Gemini API keys cleanly
const splitKeyList = (raw?: string): string[] => {
    if (!raw || !raw.trim()) return [];
    return raw
        .split(/[\s,;]+/)
        .map((k) => k.trim().replace(/^['"]|['"]$/g, ''))
        .filter((k) => k.length >= 16);
};

/**
 * Returns prioritized unique Gemini API keys:
 * 1) User/request custom keys (single or comma/newline separated)
 * 2) Server pool process.env.GEMINI_API_KEYS
 * 3) Server primary process.env.GEMINI_API_KEY
 */
export const resolveGeminiApiKeys = (customApiKey?: string): string[] => {
    const combined = [
        ...splitKeyList(customApiKey),
        ...splitKeyList(process.env.GEMINI_API_KEYS),
        ...splitKeyList(process.env.GEMINI_API_KEY),
    ];
    return Array.from(new Set(combined));
};

// Track temporary key cooldowns (ms timestamp) in memory to skip exhausted keys fast
const keyCooldownUntil = new Map<string, number>();
let roundRobinOffset = 0;

const maskKey = (key: string) =>
    key.length > 8 ? `${key.slice(0, 5)}...${key.slice(-4)}` : '***';

const isKeyHealthy = (key: string): boolean => {
    const until = keyCooldownUntil.get(key) || 0;
    return Date.now() >= until;
};

const markKeyCooldown = (key: string, minutes: number) => {
    keyCooldownUntil.set(key, Date.now() + minutes * 60 * 1000);
};

// Order healthy keys first, rotating round-robin across server pool keys when user didn't pass an explicit override
const getOrderedKeysToTry = (customApiKey?: string): string[] => {
    const allKeys = resolveGeminiApiKeys(customApiKey);
    if (allKeys.length <= 1) return allKeys;

    const customKeys = splitKeyList(customApiKey);
    const poolKeys = allKeys.filter((k) => !customKeys.includes(k));
    const rotatedPool =
        poolKeys.length > 1
            ? [
                  ...poolKeys.slice(roundRobinOffset % poolKeys.length),
                  ...poolKeys.slice(0, roundRobinOffset % poolKeys.length),
              ]
            : poolKeys;
    if (poolKeys.length > 1) {
        roundRobinOffset = (roundRobinOffset + 1) % poolKeys.length;
    }

    const combined = [...customKeys, ...rotatedPool];
    const healthy = combined.filter(isKeyHealthy);
    const cooledDown = combined.filter((k) => !isKeyHealthy(k));
    return [...healthy, ...cooledDown];
};

// Candidate Gemini models in priority order (latest active flash models first, plus safe fallbacks)
const envModel = process.env.GEMINI_MODEL?.trim();
const isRetiredModel = envModel && /gemini-(1\.5|2\.0)-flash/i.test(envModel);

export const GEMINI_CANDIDATE_MODELS: string[] = Array.from(
    new Set(
        [
            !isRetiredModel ? envModel : undefined,
            'gemini-3.8-flash',
            'gemini-3-flash-preview',
            'gemini-2.5-flash',
            'gemini-3.8-flash-lite',
            'gemini-2.5-flash-lite',
            'gemini-2.5-pro',
        ].filter((m): m is string => Boolean(m && m.trim()))
    )
);

const extractCompactGeminiError = (err: any): { code: string; shortMsg: string } => {
    const raw = err?.message || String(err || 'Unknown error');
    const codeMatch = raw.match(/"code"\s*:\s*(\d+)/) || raw.match(/\b(400|401|403|404|429|500|503)\b/);
    const code = codeMatch ? codeMatch[1] : String(err?.status || 'ERR');
    if (code === '429' || /RESOURCE_EXHAUSTED|quota|rate/i.test(raw)) {
        const retryMatch = raw.match(/retry in ([0-9hms.]+)/i);
        return {
            code: '429',
            shortMsg: `Free Tier quota exceeded${retryMatch ? ` (retry in ${retryMatch[1]})` : ''}`,
        };
    }
    if (code === '401' || code === '403' || /API_KEY_INVALID|PERMISSION_DENIED|UNAUTHENTICATED/i.test(raw)) {
        return { code: '403', shortMsg: 'API key invalid or unauthorized' };
    }
    if (code === '404' || /NOT_FOUND/i.test(raw)) {
        return { code: '404', shortMsg: 'Model not available' };
    }
    return { code, shortMsg: raw.slice(0, 120) };
};

/**
 * Executes any Gemini SDK workflow (like Files upload + generateContent) across the resolved
 * API key pool, automatically rotating to the next key on 429 quota or 401/403 auth errors.
 */
export const executeGeminiWithKeyRotation = async <T>(
    customApiKey: string | undefined,
    runner: (client: GoogleGenAI, apiKey: string) => Promise<T>
): Promise<T> => {
    const keys = getOrderedKeysToTry(customApiKey);
    if (keys.length === 0) {
        throw new Error('Gemini API key is missing. Add GEMINI_API_KEYS or GEMINI_API_KEY in backend/.env or Paper Settings.');
    }

    let lastError: any = null;
    for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        const client = new GoogleGenAI({ apiKey: key });
        try {
            return await runner(client, key);
        } catch (err: any) {
            lastError = err;
            const info = extractCompactGeminiError(err);
            console.warn(`Gemini key ${maskKey(key)} (${i + 1}/${keys.length}) failed [${info.code}]:`, info.shortMsg);
            if (info.code === '429') {
                markKeyCooldown(key, 10);
                continue;
            }
            if (info.code === '403' || info.code === '401') {
                markKeyCooldown(key, 60);
                continue;
            }
            // For non-key errors (e.g. bad payload), fail fast unless more keys remain on transient 5xx
            if (info.code === '500' || info.code === '503') {
                continue;
            }
            throw err;
        }
    }

    throw lastError || new Error('All configured Gemini API keys failed or exceeded quota.');
};

const runModelsOnSingleClient = async (
    client: GoogleGenAI,
    params: { contents: any; config?: any }
): Promise<any> => {
    let lastError: any = null;
    let quotaHitMsg: string | null = null;
    const compactLog: string[] = [];

    for (const modelName of GEMINI_CANDIDATE_MODELS) {
        try {
            const response = await client.models.generateContent({
                model: modelName,
                contents: params.contents,
                config: params.config,
            });
            if (response?.text) {
                return response;
            }
        } catch (err: any) {
            lastError = err;
            const info = extractCompactGeminiError(err);
            compactLog.push(`${modelName}:${info.code}`);
            if (info.code === '403' || info.code === '401') {
                throw new Error(`Gemini auth error [${info.code}]: ${info.shortMsg}`);
            }
            if (info.code === '429') {
                quotaHitMsg = info.shortMsg;
                // Stop hammering more models on the same quota-exhausted key so caller can rotate keys fast!
                break;
            }
            console.warn(`Gemini model ${modelName} failed [${info.code}]:`, info.shortMsg);
        }
    }

    if (quotaHitMsg) {
        throw new Error(
            `Gemini ${quotaHitMsg} (429). [${compactLog.join(', ')}]`
        );
    }
    throw new Error(
        `All Gemini models failed [${compactLog.join(', ')}]: ${lastError?.message || 'No response'}`
    );
};

// Shared helper supporting either a pre-built GoogleGenAI client OR automatic multi-key rotation via customApiKey string/undefined
export const generateGeminiContentWithFallback = async (
    clientOrCustomKey: GoogleGenAI | string | undefined,
    params: { contents: any; config?: any }
): Promise<any> => {
    if (clientOrCustomKey && typeof clientOrCustomKey !== 'string') {
        return runModelsOnSingleClient(clientOrCustomKey as GoogleGenAI, params);
    }

    const customKey = typeof clientOrCustomKey === 'string' ? clientOrCustomKey : undefined;
    return executeGeminiWithKeyRotation<any>(customKey, async (client) => {
        return runModelsOnSingleClient(client, params);
    });
};

export const generateQuizQuestions = async (
    prompt: string,
    file?: Express.Multer.File,
    customApiKey?: string
) => {
    const systemInstruction = `You are an expert exam question creator and OCR digitizer. 
Generate or extract multiple-choice questions based on the provided text, instructions, or uploaded document/image.
If math or scientific formulas appear, wrap them nicely in LaTeX with single dollar signs (e.g. $x^2$, $\\frac{a}{b}$). Preserve Telugu/Hindi/English Unicode accurately.
Always return ONLY a raw JSON array of objects. Do not include any markdown formatting like \`\`\`json.
Each object in the array must strictly have this structure:
{
  "questionText": "What is the capital of France?",
  "options": ["London", "Paris", "Berlin", "Madrid"],
  "correctAnswer": "Paris",
  "marks": 4,
  "chapterName": "General",
  "difficulty": "MEDIUM",
  "questionType": "MCQ",
  "explanation": "Brief 1-2 line solution"
}
Make sure 'options' is an array of 4 strings. 'correctAnswer' must exactly match one of the 'options'.`;

    try {
        return await executeGeminiWithKeyRotation(customApiKey, async (client) => {
            let contents: any[] = [];
            if (file) {
                try {
                    const uploadedFile = await client.files.upload({
                        file: file.path,
                        config: { mimeType: file.mimetype }
                    });
                    contents = [
                        uploadedFile,
                        { text: prompt || 'Extract or generate quiz questions from this document.' }
                    ];
                } catch {
                    try {
                        const fileBytes = fs.readFileSync(file.path).toString('base64');
                        contents = [
                            { inlineData: { data: fileBytes, mimeType: file.mimetype } },
                            { text: prompt || 'Extract or generate quiz questions from this file.' }
                        ];
                    } catch {
                        contents = [{ text: prompt }];
                    }
                }
            } else {
                contents = [{ text: prompt }];
            }

            const response = await runModelsOnSingleClient(client, {
                contents,
                config: {
                    systemInstruction,
                    responseMimeType: 'application/json',
                }
            });

            if (response.text) {
                const parsed = JSON.parse(response.text);
                const qList = Array.isArray(parsed) ? parsed : (parsed.questions || []);
                if (qList.length > 0) return qList;
            }
            throw new Error('Empty quiz questions response');
        });
    } catch (lastError: any) {
        console.warn("All Gemini API keys/models failed, using curriculum synthesis fallback. Reason:", lastError?.message);
        return generateCurriculumQuestionsFallback(prompt);
    } finally {
        if (file && fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
        }
    }
};

export const parseRawExamTextToMCQs = async (
    rawText: string,
    defaultMarks = 4,
    chapterHint = 'General',
    customApiKey?: string,
    autoSolve = true
) => {
    if (!rawText || !rawText.trim()) return [];

    const systemInstruction = `You are an expert exam question digitizer and NTA/Eduracle test parsing engine.
Your task is to take unformatted, pasted raw text containing multiple-choice or objective questions (MCQs), which might come from Word, PDF, or text papers (in English, Telugu, Hindi, or mixed languages), and parse every question into a structured JSON array.

Guidelines:
1. Extract every distinct question found in the text.
2. Clean the question text: remove numbering prefixes like "1.", "Q1:", "Question 1)", etc.
3. If math or scientific formulas appear, keep or wrap them nicely in LaTeX format with single dollar signs (e.g. $E=mc^2$ or $\\frac{a}{b}$).
4. Extract 4 options cleanly without "(A)", "A)", "A." prefixes. If only 2 or 3 options exist for an MCQ, provide plausible options to complete 4 options.
5. Identify the correct answer:
   - First check if an answer key or solution appears inline ("Ans: B") OR in a separate answer key table at the bottom ("1-A, 2-C"). Match it to the exact text of that option.
   - ${autoSolve ? "If no answer key is provided in the text, solve the question accurately and set 'correctAnswer' to the exact matching option string, plus write a crisp 1-2 line 'explanation'." : "If no answer key is provided, pick the first option cleanly as default."}
6. Determine 'difficulty' ('EASY', 'MEDIUM', or 'HARD'), 'topicName' (short sub-topic if clear), and 'questionType' ('MCQ', 'INTEGER', 'ASSERTION_REASON', 'TRUE_FALSE').
7. Return strictly a raw JSON array of objects without markdown fences.

Each object must follow this schema:
{
  "questionText": "string",
  "options": ["string", "string", "string", "string"],
  "correctAnswer": "string (must exactly match one of the options)",
  "marks": number,
  "chapterName": "string",
  "topicName": "string",
  "difficulty": "EASY" | "MEDIUM" | "HARD",
  "questionType": "MCQ" | "INTEGER" | "ASSERTION_REASON" | "TRUE_FALSE",
  "explanation": "string"
}`;

    try {
        return await executeGeminiWithKeyRotation(customApiKey, async (client) => {
            const response = await runModelsOnSingleClient(client, {
                contents: [
                    {
                        text: `Default marks per question: ${defaultMarks}. Default chapter/section hint: "${chapterHint}".\n\nRaw text to parse into MCQs:\n${rawText}`
                    }
                ],
                config: {
                    systemInstruction,
                    responseMimeType: 'application/json',
                }
            });

            if (response.text) {
                const parsedJson = JSON.parse(response.text);
                const qList = Array.isArray(parsedJson) ? parsedJson : ((parsedJson as any).questions || []);
                if (qList.length > 0) return qList;
            }
            throw new Error('Empty parsed MCQ response');
        });
    } catch (error: any) {
        console.warn("Gemini MCQ parse failed across all keys, using local heuristic fallback:", error?.message || error);
        return parseRawExamTextLocally(rawText, defaultMarks, chapterHint);
    }
};

// ==========================================
// SMART LOCAL HEURISTIC PARSER (OFFLINE FALLBACK)
// ==========================================
function parseRawExamTextLocally(rawText: string, defaultMarks = 4, chapterHint = 'General'): any[] {
    const questions: any[] = [];
    const lines = rawText.split('\n');

    // Split into question blocks using numbers like "1.", "2.", "Q1", "Question 1"
    const rawBlocks: string[] = [];
    let currentBlock = '';

    for (const line of lines) {
        const trimmed = line.trim();
        if (/^(?:\d+[\.\:\)]|\bQ(?:uestion)?\s*\d+[\.\:\)])/i.test(trimmed)) {
            if (currentBlock.trim()) {
                rawBlocks.push(currentBlock.trim());
            }
            currentBlock = trimmed;
        } else {
            currentBlock += '\n' + line;
        }
    }
    if (currentBlock.trim()) {
        rawBlocks.push(currentBlock.trim());
    }

    // If no numbered blocks were found, treat whole text as 1 block
    if (rawBlocks.length === 0 && rawText.trim()) {
        rawBlocks.push(rawText.trim());
    }

    for (const block of rawBlocks) {
        const blockLines = block.split('\n').map(l => l.trim()).filter(Boolean);
        if (blockLines.length === 0) continue;

        let qText = '';
        const optionsMap: Record<string, string> = {};
        let answerKey = '';

        // Option detector regex: (A), A), A., (1), 1)
        const optRegex = /^\s*(?:\(?([A-Da-d])\)?[\.\:\-\)]|\b([A-Da-d])[\.\:\-\)])\s*(.*)$/;
        const ansRegex = /^(?:Ans(?:wer)?|Correct(?:\s*Option)?|Key)[\s\:\-\=]+(?:\(?([A-Da-d])\)?|(.*))$/i;

        let currentOptionKey = '';

        for (const line of blockLines) {
            const ansMatch = line.match(ansRegex);
            if (ansMatch) {
                answerKey = (ansMatch[1] || ansMatch[2] || '').trim().toUpperCase();
                continue;
            }

            const optMatch = line.match(optRegex);
            if (optMatch) {
                currentOptionKey = (optMatch[1] || optMatch[2]).toUpperCase();
                optionsMap[currentOptionKey] = optMatch[3] || '';
            } else if (currentOptionKey) {
                optionsMap[currentOptionKey] += ' ' + line;
            } else {
                qText += (qText ? ' ' : '') + line;
            }
        }

        // Clean question text of leading question numbering
        qText = qText.replace(/^(?:\d+[\.\:\)]|\bQ(?:uestion)?\s*\d+[\.\:\)])\s*/i, '').trim();

        // Build 4 options
        const optA = (optionsMap['A'] || '').trim() || 'Option A';
        const optB = (optionsMap['B'] || '').trim() || 'Option B';
        const optC = (optionsMap['C'] || '').trim() || 'Option C';
        const optD = (optionsMap['D'] || '').trim() || 'Option D';
        const options = [optA, optB, optC, optD];

        let correctAnswer = optA;
        if (answerKey === 'B') correctAnswer = optB;
        else if (answerKey === 'C') correctAnswer = optC;
        else if (answerKey === 'D') correctAnswer = optD;
        else if (answerKey && options.includes(answerKey)) correctAnswer = answerKey;

        if (qText) {
            questions.push({
                questionText: qText,
                options,
                correctAnswer,
                marks: defaultMarks,
                chapterName: chapterHint || 'General',
                difficulty: 'MEDIUM'
            });
        }
    }

    return questions;
}

// Fallback question synthesizer when offline or API key is not configured
function generateCurriculumQuestionsFallback(prompt: string): any[] {
    const isMath = /math|integral|matrix|calculus|trig/i.test(prompt);
    const isBio = /bio|cell|organ|plant|animal|gene/i.test(prompt);

    if (isMath) {
        return [
            {
                questionText: 'If the matrix $A = \\begin{pmatrix} 2 & k \\\\ 4 & 6 \\end{pmatrix}$ is singular, then the value of $k$ is equal to:',
                options: ['3', '4', '2', '0'],
                correctAnswer: '3',
                marks: 4,
                chapterName: 'Mathematics: Matrices & Determinants',
                difficulty: 'MEDIUM'
            },
            {
                questionText: 'The value of the definite integral $\\int_{0}^{\\pi/2} \\frac{\\sqrt{\\sin x}}{\\sqrt{\\sin x} + \\sqrt{\\cos x}} \\, dx$ is:',
                options: ['\\frac{\\pi}{4}', '\\frac{\\pi}{2}', '\\pi', '0'],
                correctAnswer: '\\frac{\\pi}{4}',
                marks: 4,
                chapterName: 'Mathematics: Definite Integrals',
                difficulty: 'MEDIUM'
            },
            {
                questionText: 'The length of the latus rectum of the parabola $y^2 = 16x$ is:',
                options: ['16', '4', '8', '32'],
                correctAnswer: '16',
                marks: 4,
                chapterName: 'Mathematics: Conics',
                difficulty: 'EASY'
            }
        ];
    }

    if (isBio) {
        return [
            {
                questionText: 'Which organelle is universally known as the powerhouse of the eukaryotic cell for ATP generation?',
                options: ['Mitochondria', 'Chloroplast', 'Ribosome', 'Golgi Apparatus'],
                correctAnswer: 'Mitochondria',
                marks: 4,
                chapterName: 'Biology: Cell Structure',
                difficulty: 'EASY'
            },
            {
                questionText: 'During photosynthesis in green plants, the light reactions take place specifically in:',
                options: ['Thylakoid Membrane of Chloroplast', 'Stroma of Chloroplast', 'Cytoplasm', 'Mitochondrial Matrix'],
                correctAnswer: 'Thylakoid Membrane of Chloroplast',
                marks: 4,
                chapterName: 'Biology: Plant Physiology',
                difficulty: 'MEDIUM'
            }
        ];
    }

    // Default Physics / Science questions
    return [
        {
            questionText: 'A particle moves along the x-axis with acceleration $a = 4\\text{ m/s}^2$ starting from rest ($u = 0$). Its velocity after $t = 5\\text{ s}$ is:',
            options: ['20 m/s', '25 m/s', '15 m/s', '10 m/s'],
            correctAnswer: '20 m/s',
            marks: 4,
            chapterName: 'Physics: Kinematics',
            difficulty: 'EASY'
        },
        {
            questionText: 'A block of mass $m = 2\\text{ kg}$ is pulled on a horizontal surface with coefficient of friction $\\mu = 0.4$. The maximum static friction force is ($g = 10\\text{ m/s}^2$):',
            options: ['8 N', '6 N', '4 N', '10 N'],
            correctAnswer: '8 N',
            marks: 4,
            chapterName: "Physics: Newton's Laws & Friction",
            difficulty: 'MEDIUM'
        },
        {
            questionText: 'The oxidation state of Chromium in Potassium Dichromate ($\\text{K}_2\\text{Cr}_2\\text{O}_7$) is:',
            options: ['+6', '+3', '+4', '+2'],
            correctAnswer: '+6',
            marks: 4,
            chapterName: 'Chemistry: Redox Reactions',
            difficulty: 'EASY'
        }
    ];
}
