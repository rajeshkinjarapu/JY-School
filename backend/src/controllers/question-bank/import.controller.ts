import { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import axios from 'axios';
import {
  executeGeminiWithKeyRotation,
  generateGeminiContentWithFallback,
} from '../../utils/gemini';

// Helper to parse standard question structures from raw text
const parseQuestionFromText = (text: string) => {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  
  let questionText = '';
  let optionA = '';
  let optionB = '';
  let optionC = '';
  let optionD = '';
  let correctAnswer = 'A';
  let solution = '';
  let subject = 'Mathematics';
  let chapter = 'Algebra';
  let topic = 'Number System';
  let type = 'MCQ_SINGLE';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.toUpperCase() === 'MATHEMATICS' || line.toUpperCase() === 'PHYSICS' || line.toUpperCase() === 'CHEMISTRY') {
      subject = line.charAt(0) + line.slice(1).toLowerCase();
      continue;
    }

    const qMatch = line.match(/^(?:Q\d+|\d+)\.\s+(.+)$/i);
    if (qMatch && !optionA) {
      questionText = qMatch[1];
      
      if (i + 1 < lines.length) {
        const nextLine = lines[i + 1];
        
        const inlineOpts = nextLine.match(/(?:1\.\s+|A\.\s+|a\)\s+)(.+?)\s+(?:2\.\s+|B\.\s+|b\)\s+)(.+?)\s+(?:3\.\s+|C\.\s+|c\)\s+)(.+?)\s+(?:4\.\s+|D\.\s+|d\)\s+)(.+)$/);
        
        if (inlineOpts) {
          optionA = inlineOpts[1].trim();
          optionB = inlineOpts[2].trim();
          optionC = inlineOpts[3].trim();
          optionD = inlineOpts[4].trim();
          i++; 
        }
      }
    }
  }

  return {
    subject,
    chapter,
    topic,
    type,
    difficulty: 'Medium',
    questionText: questionText || text,
    optionA,
    optionB,
    optionC,
    optionD,
    correctAnswer,
    solution,
    marks: 4,
    negativeMarks: -1
  };
};

  export const parseWithGemini = async (req: Request, res: Response) => {
  try {
    const { text, subject, provider = 'gemini', apiKey, imageBase64, imageMimeType } = req.body;
    if (!text && !imageBase64) {
      return res.status(400).json({ message: 'Text input or image is required.' });
    }

    const promptText = `You are an AI assistant for an exam portal. Extract multiple exam questions from the provided content (which may be text, a handwritten document, an image, or a PDF). 
Your primary goal is to perfectly transcribe the content, including handwritten text and mathematical equations, into a structured JSON array of objects.
Do not wrap the output in markdown code blocks like \`\`\`json. Just return the raw JSON array.
Each object must strictly match this structure:
{
  "subject": "${subject || 'Physics'}",
  "chapter": "Extracted chapter or empty string",
  "topic": "Extracted topic or empty string",
  "type": "MCQ_SINGLE" | "MCQ_MULTI" | "NUMERICAL",
  "difficulty": "Easy" | "Medium" | "Hard",
  "questionText": "Question text in LaTeX format if math/science. Enclose math in \\\\( \\\\) or \\\\[ \\\\]. \\n**CRITICAL FORMATTING RULES**:\\n1. For **Matching questions**, strictly format like this:\\nMatch the following:\\n       'Column I'                 'Column II'\\n(a) Item 1                   (i) Match 1\\n(b) Item 2                   (ii) Match 2\\n(c) Item 3                   (iii) Match 3\\n(d) Item 4                   (iv) Match 4\\n\\n2. For **Assertion-Reason questions**, strictly format like this:\\nAssertion (A): [Assertion text here]\\nReason (R): [Reason text here]\\n",
  "optionA": "Option A text",
  "optionB": "Option B text",
  "optionC": "Option C text",
  "optionD": "Option D text",
  "correctAnswer": "A, B, C, or D (or value if numerical)",
  "solution": "Explanation",
  "marks": 4,
  "negativeMarks": -1
}
Raw Text/Image Content:
${text || ''}`;

    let parsed = null;

    if (provider === 'gemini') {
      let contents: any = promptText;
      if (imageBase64) {
        contents = [
          { text: promptText },
          { inlineData: { data: imageBase64, mimeType: imageMimeType || 'image/jpeg' } }
        ];
      }

      const response = await generateGeminiContentWithFallback(apiKey, {
        contents: contents,
        config: {
          responseMimeType: 'application/json',
        }
      });
      if (response.text) {
        parsed = JSON.parse(response.text.replace(/```json\n?|```/gi, '').trim());
      }
    } else if (provider === 'chatgpt') {
      if (!apiKey) throw new Error("ChatGPT API key is required");
      const response = await axios.post('https://api.openai.com/v1/chat/completions', {
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: promptText }]
      }, {
        headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' }
      });
      const content = response.data.choices[0].message.content;
      parsed = JSON.parse(content.replace(/```json\n?|```/g, ''));
    } else if (provider === 'claude') {
      if (!apiKey) throw new Error("Claude API key is required");
      const response = await axios.post('https://api.anthropic.com/v1/messages', {
        model: 'claude-3-haiku-20240307',
        max_tokens: 4000,
        messages: [{ role: 'user', content: promptText }]
      }, {
        headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' }
      });
      const content = response.data.content[0].text;
      parsed = JSON.parse(content.replace(/```json\n?|```/g, ''));
    } else if (provider === 'deepseek') {
      if (!apiKey) throw new Error("DeepSeek API key is required");
      const response = await axios.post('https://api.deepseek.com/chat/completions', {
        model: 'deepseek-chat',
        messages: [{ role: 'user', content: promptText }]
      }, {
        headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' }
      });
      const content = response.data.choices[0].message.content;
      parsed = JSON.parse(content.replace(/```json\n?|```/g, ''));
    } else {
      throw new Error("Invalid provider");
    }

    if (parsed) {
      if (!Array.isArray(parsed)) {
          parsed = [parsed];
      }
      return res.status(200).json({ questions: parsed });
    }
    
    return res.status(500).json({ message: 'Failed to generate content.' });
  } catch (error: any) {
    console.error('AI parsing error:', error);
    return res.status(500).json({ message: error.response?.data?.error?.message || error.message || 'Server error' });
  }
};
export const importQuestionFile = async (req: Request, res: Response) => {
  return res.status(501).json({ message: 'Not implemented' });
};

/**
 * parseDocxWithGemini
 * Uploads a .docx file directly to the Gemini Files API and
 * asks Gemini to extract all exam questions including equations & symbols.
 */
export const parseDocxWithGemini = async (req: Request, res: Response) => {
  let filePath: string | undefined;
  try {
    const { subject, apiKey, outputMode } = req.body;
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded.' });
    }

    filePath = req.file.path;
    const localDocxPath = filePath;
    const originalFileName = req.file.originalname;
    const mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    const resultPayload = await executeGeminiWithKeyRotation(apiKey, async (ai) => {
      const uploadedFile = await ai.files.upload({
        file: localDocxPath,
        mimeType,
        name: path.basename(localDocxPath),
        displayName: originalFileName,
      } as any);

      const fileUri = uploadedFile.uri;
      if (!fileUri) throw new Error('File upload to Gemini failed — no URI returned.');

      try {
        if (outputMode === 'academic-sections' || outputMode === 'academic-latex') {
          const isSectionsMode = outputMode === 'academic-sections';
          const academicPrompt = isSectionsMode
            ? `You are an expert Indian school exam paper parser. Read the ENTIRE uploaded Word document (.docx) carefully — preserve EVERY section and EVERY question verbatim (fixing only math equations into $...$ / $$...$$ KaTeX LaTeX, options into (A)-(D), blanks into _____, tables into "Col A | Col B" pipe rows, internal choices with [OR], and marks badges as [MARKS:X]). Do NOT drop any question!

Return ONLY raw JSON (no markdown fences) matching this exact object:
{
  "examName": "Extracted exam title or SCHOOL EXAMINATION",
  "examSubject": "${subject || 'General'}",
  "maxMarks": "Extracted total marks or 80",
  "time": "Extracted duration or 3 Hours",
  "instructions": "General instructions separated by newline",
  "sections": [
    {
      "name": "SECTION - A (MULTIPLE CHOICE QUESTIONS)",
      "sectionType": "MCQ | ASSERTION_REASON | FILL_BLANKS | MATCH | VSA_2M | SA_4M | LA_8M | DIAGRAM | MIXED",
      "instructions": "Section instructions",
      "marksPerQuestion": "1",
      "totalQuestions": "count",
      "attemptCount": "count",
      "layout": "1-col",
      "numberingMode": "restart or continue",
      "marksMode": "uniform",
      "content": "All numbered questions of this section separated by blank lines"
    }
  ],
  "answerKey": "Brief answer key if answers/solutions exist in the document"
}`
            : `You are an expert Indian school exam paper typesetter. Read the ENTIRE uploaded Word document (.docx) carefully — preserve EVERY section, EVERY question (MCQs, Assertion-Reason, Fill in the Blanks with \\underline{\\hspace{2.5cm}}, Match the Following with tabular, 2M/4M/8M descriptive questions, internal [OR] choices, and mathematical equations in $...$ / $$...$$).

Return ONLY raw JSON (no markdown fences) matching this exact object:
{
  "examName": "Extracted exam title or SCHOOL EXAMINATION",
  "examSubject": "${subject || 'General'}",
  "maxMarks": "Extracted total marks or 80",
  "time": "Extracted duration or 3 Hours",
  "instructions": "General instructions separated by newline",
  "latexCode": "Complete valid LaTeX document (\\\\documentclass[12pt]{article} ... \\\\begin{document} ... \\\\section*{...} ... \\\\begin{enumerate} ... \\\\item ... \\\\hfill [X Marks] ... \\\\end{document}) containing ALL questions from the document.",
  "answerKey": "Brief answer key if answers/solutions exist in the document"
}`;

          const response = await generateGeminiContentWithFallback(ai, {
            contents: [
              {
                role: 'user',
                parts: [
                  { text: academicPrompt },
                  { fileData: { mimeType, fileUri } },
                ],
              },
            ],
            config: {
              responseMimeType: 'application/json',
              maxOutputTokens: 16384,
            },
          });

          const parsedObj = response.text ? JSON.parse(response.text.replace(/```json\n?|```/gi, '').trim()) : {};
          return { mode: 'academic', body: parsedObj };
        }

        const prompt = `You are an expert exam question extractor. You are given a Word document (.docx) that may contain exam questions, mathematical equations (in OMML / MathML format), symbols, and tables.

Your job:
- Read every question in the document carefully.
- Convert ALL mathematical expressions, equations, and symbols into LaTeX format.
  - Use \\( ... \\) for inline math.
  - Use \\[ ... \\] for display/block math.
- For Matching Type questions format them exactly as:
     Column I              Column II
(a) item1          (i) match1
(b) item2          (ii) match2
- For Assertion-Reason questions format them as:
Assertion (A): ...
Reason (R): ...

Return ONLY a raw JSON array (no markdown code blocks) where each element has:
{
  "subject": "${subject || 'General'}",
  "chapter": "",
  "topic": "",
  "type": "MCQ_SINGLE",
  "difficulty": "Medium",
  "questionText": "Question with LaTeX math",
  "optionA": "Option A with LaTeX if needed",
  "optionB": "Option B",
  "optionC": "Option C",
  "optionD": "Option D",
  "correctAnswer": "A",
  "solution": "",
  "marks": 1,
  "negativeMarks": 0
}`;

        const response = await generateGeminiContentWithFallback(ai, {
          contents: [
            {
              role: 'user',
              parts: [
                { text: prompt },
                { fileData: { mimeType, fileUri } },
              ],
            },
          ],
          config: { responseMimeType: 'application/json' },
        });

        let parsed = null;
        if (response.text) {
          parsed = JSON.parse(response.text.replace(/```json\n?|```/g, ''));
        }
        if (!Array.isArray(parsed)) parsed = parsed ? [parsed] : [];
        return { mode: 'mcq', body: { questions: parsed } };
      } finally {
        try { await ai.files.delete({ name: uploadedFile.name! }); } catch (_) {}
      }
    });

    return res.status(200).json(resultPayload.body);
  } catch (error: any) {
    console.error('DOCX parse error:', error);
    return res.status(500).json({ message: error.message || 'Failed to parse document.' });
  } finally {
    // Always clean up the local temp file
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
};

/**
 * generateAnswerKeyWithGemini
 * Solves the provided question paper using Gemini AI and returns an answer key.
 */
export const generateAnswerKeyWithGemini = async (req: Request, res: Response) => {
  try {
    const { subjectContents, provider = 'gemini', apiKey } = req.body;
    
    if (!subjectContents || typeof subjectContents !== 'object') {
      return res.status(400).json({ message: 'subjectContents is required' });
    }

    const prompt = `You are an expert exam evaluator. I am providing you with the text of an exam paper. The paper may contain multiple subjects, each with a list of multiple-choice questions.

Your job:
- Read every question and its options carefully.
- Determine the correct answer for each question.
- Return ONLY a raw JSON object (no markdown code blocks) mapping the Subject Name to another object that maps Question Number to the Correct Option Letter (A, B, C, or D).

Example Output Format:
{
  "Maths": {
    "1": "A",
    "2": "C"
  },
  "Physics": {
    "26": "B"
  }
}

Exam Paper Content:
${JSON.stringify(subjectContents)}
`;

    let answerKey = {};
    let responseText = '';

    if (provider === 'gemini') {
      const response = await generateGeminiContentWithFallback(apiKey, {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: { responseMimeType: 'application/json' },
      });
      responseText = response.text || '';
    } else if (provider === 'openrouter') {
      if (!apiKey) throw new Error('OpenRouter API key is missing');
      const response = await axios.post('https://openrouter.ai/api/v1/chat/completions', {
        model: 'stealth/ox-alpha',
        response_format: { type: "json_object" },
        messages: [{ role: 'user', content: prompt }]
      }, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      });
      responseText = response.data.choices[0].message.content || '';
    } else if (provider === 'chatgpt') {
       if (!apiKey) throw new Error('ChatGPT API key is missing');
       const response = await axios.post('https://api.openai.com/v1/chat/completions', {
         model: 'gpt-4o-mini',
         response_format: { type: "json_object" },
         messages: [{ role: 'user', content: prompt }]
       }, {
         headers: {
           'Authorization': `Bearer ${apiKey}`,
           'Content-Type': 'application/json'
         }
       });
       responseText = response.data.choices[0].message.content || '';
    } else if (provider === 'claude') {
       if (!apiKey) throw new Error('Claude API key is missing');
       const response = await axios.post('https://api.anthropic.com/v1/messages', {
         model: 'claude-3-haiku-20240307',
         max_tokens: 4000,
         messages: [{ role: 'user', content: prompt }]
       }, {
         headers: {
           'x-api-key': apiKey,
           'anthropic-version': '2023-06-01',
           'Content-Type': 'application/json'
         }
       });
       responseText = response.data.content[0].text || '';
    } else {
       throw new Error('Unsupported provider');
    }

    if (responseText) {
      answerKey = JSON.parse(responseText.replace(/\`\`\`json\n?|\`\`\`/g, ''));
    }

    return res.status(200).json({ answerKey });
  } catch (error: any) {
    console.error('generateAnswerKeyWithGemini error:', error);
    return res.status(500).json({ message: error.message || 'Failed to generate answer key.' });
  }
};

/**
 * Shared provider invocation helper returning raw text from Gemini, ChatGPT, Claude, or DeepSeek.
 */
async function invokeAcademicLLM(params: {
  provider: string;
  apiKey?: string;
  prompt: string;
  imageBase64?: string;
  imageMimeType?: string;
  attachments?: Array<{ base64: string; mimeType?: string; name?: string }>;
  maxTokens?: number;
}): Promise<string> {
  const {
    provider,
    apiKey,
    prompt,
    imageBase64,
    imageMimeType,
    attachments,
    maxTokens = 16384,
  } = params;
  const activeProvider = (provider || 'gemini').toLowerCase();

  const normalizedAttachments: Array<{ base64: string; mimeType: string }> = Array.isArray(
    attachments,
  )
    ? attachments
        .filter((a) => a && typeof a.base64 === 'string' && a.base64.trim().length > 0)
        .map((a) => ({
          base64: a.base64.trim(),
          mimeType: a.mimeType || 'image/jpeg',
        }))
    : [];
  if (normalizedAttachments.length === 0 && imageBase64) {
    normalizedAttachments.push({
      base64: imageBase64,
      mimeType: imageMimeType || 'image/jpeg',
    });
  }

  if (activeProvider === 'gemini') {
    const contents: any =
      normalizedAttachments.length > 0
        ? [
            { text: prompt },
            ...normalizedAttachments.map((att) => ({
              inlineData: { data: att.base64, mimeType: att.mimeType },
            })),
          ]
        : prompt;
    const response = await generateGeminiContentWithFallback(apiKey, {
      contents,
      config: {
        responseMimeType: 'application/json',
        maxOutputTokens: maxTokens,
      },
    });
    return response.text || '';
  }

  if (activeProvider === 'chatgpt') {
    if (!apiKey) throw new Error('ChatGPT API key is required');
    const imageAtts = normalizedAttachments.filter((a) => a.mimeType.startsWith('image/'));
    const userContent: any =
      imageAtts.length > 0
        ? [
            { type: 'text', text: prompt },
            ...imageAtts.map((att) => ({
              type: 'image_url',
              image_url: { url: `data:${att.mimeType};base64,${att.base64}` },
            })),
          ]
        : prompt;
    const response = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: 'gpt-4o-mini',
        max_tokens: Math.min(maxTokens, 16384),
        response_format: { type: 'json_object' },
        messages: [{ role: 'user', content: userContent }],
      },
      { headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' } },
    );
    return response.data.choices[0].message.content || '';
  }

  if (activeProvider === 'claude') {
    if (!apiKey) throw new Error('Claude API key is required');
    const response = await axios.post(
      'https://api.anthropic.com/v1/messages',
      {
        model: 'claude-3-haiku-20240307',
        max_tokens: Math.min(maxTokens, 4096),
        messages: [{ role: 'user', content: prompt }],
      },
      {
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json',
        },
      },
    );
    return response.data.content[0].text || '';
  }

  if (activeProvider === 'deepseek') {
    if (!apiKey) throw new Error('DeepSeek API key is required');
    const response = await axios.post(
      'https://api.deepseek.com/chat/completions',
      {
        model: 'deepseek-chat',
        max_tokens: Math.min(maxTokens, 8192),
        messages: [{ role: 'user', content: prompt }],
      },
      { headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' } },
    );
    return response.data.choices[0].message.content || '';
  }

  throw new Error(`Unsupported AI provider: ${activeProvider}`);
}

/**
 * generateAcademicPaperWithGemini
 * Unified fast endpoint supporting:
 * - plan-blueprint: Fast ~1.5s section blueprint planning for parallel generation
 * - active-section: Parallel section question generation (with printable SVG diagrams)
 * - regenerate-question: Instant 1-question AI swap inside the A4 paper
 * - ai-edit-paper: Conversational AI edits on existing paper sections
 * - parse-pasted-paper: Converts pasted plain text, LaTeX, PDF, or photo into clean sections
 * - generate-latex / auto-blueprint: Direct full-paper generation
 */
export const generateAcademicPaperWithGemini = async (req: Request, res: Response) => {
  try {
    const {
      promptText,
      subject = 'General',
      examClass = '',
      totalMarks = '80',
      mode = 'auto-blueprint',
      sectionsBlueprint = [],
      activeSection = null,
      currentQuestion = '',
      currentSections = [],
      targetQuestionNumbers = [],
      existingQuestionsContext = '',
      questionStartNumber = 1,
      includeSvgDiagrams = false,
      verbatimOnly = false,
      paperLanguage = 'English',
      provider = 'gemini',
      apiKey,
      imageBase64,
      imageMimeType,
      attachments = [],
    } = req.body;

    const hasAttachments =
      Array.isArray(attachments) && attachments.some((a: any) => Boolean(a?.base64));

    if (
      !promptText &&
      !imageBase64 &&
      !hasAttachments &&
      !Array.isArray(sectionsBlueprint) &&
      !activeSection &&
      !currentQuestion
    ) {
      return res.status(400).json({ message: 'Prompt, blueprint, or image is required.' });
    }

    const langNorm = String(paperLanguage || 'English').trim().toLowerCase();
    const subjNorm = String(subject || '').trim().toLowerCase();
    const effectiveLang =
      langNorm === 'english' && subjNorm === 'telugu'
        ? 'telugu'
        : langNorm === 'english' && subjNorm === 'hindi'
          ? 'hindi'
          : langNorm;

    const languageRule = effectiveLang.includes('bilingual') && effectiveLang.includes('telugu')
      ? `\n8. LANGUAGE & SCRIPT RULE (BILINGUAL ENGLISH + TELUGU):
   - Write EVERY question in clear English first, followed immediately on the next line by its accurate translation in pure natural Unicode Telugu script (Telugu Unicode block U+0C00..U+0C7F).
   - Provide bilingual English + Telugu text cleanly inside MCQ options (A)-(D), Assertion-Reason statements, and instructions.
   - ALWAYS keep structural tokens in ASCII: question numbering ("1. ", "2. "), option labels ("(A) ", "(B) ", "(C) ", "(D) "), "[OR]", "[MARKS:X]", "_____", and section titles ("SECTION - A", etc.).`
      : effectiveLang.includes('bilingual') && effectiveLang.includes('hindi')
        ? `\n8. LANGUAGE & SCRIPT RULE (BILINGUAL ENGLISH + HINDI):
   - Write EVERY question in clear English first, followed immediately on the next line by its accurate translation in pure natural Unicode Hindi Devanagari script (Devanagari Unicode block U+0900..U+097F).
   - Provide bilingual English + Hindi text cleanly inside MCQ options (A)-(D), Assertion-Reason statements, and instructions.
   - ALWAYS keep structural tokens in ASCII: question numbering ("1. ", "2. "), option labels ("(A) ", "(B) ", "(C) ", "(D) "), "[OR]", "[MARKS:X]", "_____", and section titles ("SECTION - A", etc.).`
        : effectiveLang.includes('telugu')
          ? `\n8. LANGUAGE & SCRIPT RULE (PURE TELUGU MEDIUM):
   - Write ALL question stems, MCQ options, Assertion & Reason statements, Fill in the Blanks sentences, Match the Following items, Descriptive questions, Section instructions, General instructions, and Answer Key in PURE NATURAL UNICODE TELUGU SCRIPT (U+0C00..U+0C7F) with authentic school textbook terminology.
   - NEVER transliterate Telugu into Roman/English letters.
   - Keep formatting markers strictly in ASCII so paper layout works cleanly: question numbers ("1. ", "2. "), MCQ option prefixes ("(A) ", "(B) ", "(C) ", "(D) "), "[OR]", "[MARKS:X]", "_____", pipe tables ("Col A | Col B"), and section headings ("SECTION - A", etc.).`
          : effectiveLang.includes('hindi')
            ? `\n8. LANGUAGE & SCRIPT RULE (PURE HINDI MEDIUM):
   - Write ALL question stems, MCQ options, Assertion & Reason statements, Fill in the Blanks sentences, Match the Following items, Descriptive questions, Section instructions, General instructions, and Answer Key in PURE NATURAL UNICODE HINDI DEVANAGARI SCRIPT (U+0900..U+097F) with authentic school textbook terminology.
   - NEVER transliterate Hindi into Roman/English letters (Hinglish).
   - Keep formatting markers strictly in ASCII so paper layout works cleanly: question numbers ("1. ", "2. "), MCQ option prefixes ("(A) ", "(B) ", "(C) ", "(D) "), "[OR]", "[MARKS:X]", "_____", pipe tables ("Col A | Col B"), and section headings ("SECTION - A", etc.).`
            : `\n8. LANGUAGE & SCRIPT RULE: Write in crisp, grammatical academic English (or preserve Telugu/Hindi Unicode verbatim if the prompt or uploaded source asks for those languages).`;

    const svgDiagramRule = includeSvgDiagrams
      ? `\n9. Printable Vector SVG Diagrams: When a question asks about a geometry figure (triangle, circle, angle, tangent, coordinate graph), physics circuit/lens/ray diagram, bar/pie chart, or biology schematic, DO NOT write "[DIAGRAM_NOTE: ...]". Instead, generate a crisp BLACK-AND-WHITE printable inline SVG directly inside [SVG]...[/SVG] tags!
   SVG rules:
   - Strictly self-contained: <svg viewBox="0 0 260 150" width="230" height="132" xmlns="http://www.w3.org/2000/svg">...</svg>
   - Use ONLY stroke="#000000", fill="none" (or light #f1f5f9 fill for shaded regions), stroke-width="1.6", and crisp <text font-size="11" font-family="serif" fill="#000000"> labels.
   - NO <script>, NO external URLs, NO dark backgrounds. Keep SVG compact and single-line or clean inside [SVG]...[/SVG].`
      : `\n9. STRICT NO-DIAGRAM RULE: Do NOT generate [SVG]...[/SVG] diagrams and do NOT invent [DIAGRAM_NOTE: ...] placeholders or "Draw a ray diagram" sub-questions unless explicitly present in the teacher's provided text.`;

    const formattingRules = `CRITICAL FORMATTING SYNTAX FOR EVERY QUESTION:
1. Math/Chemistry formulas: Always wrap inline math in $...$ and display equations in $$...$$ (valid KaTeX LaTeX).
2. Number every question inside each section cleanly starting at "${questionStartNumber}. ", "${Number(questionStartNumber) + 1}. ", etc. Leave a blank line between questions.
3. MCQs: Put options on separate lines as:
   (A) option 1
   (B) option 2
   (C) option 3
   (D) option 4
4. Assertion & Reason questions: Format strictly as:
   ${questionStartNumber}. Assertion (A): [statement]
   Reason (R): [reason]
   (A) Both A and R are true and R is the correct explanation of A.
   (B) Both A and R are true but R is not the correct explanation of A.
   (C) A is true but R is false.
   (D) A is false but R is true.
5. Fill in the Blanks: Use "_____" (5 underscores) for blanks.
6. Match the Following: Format cleanly with a pipe "|" and shuffled List - B order (answer brackets are rendered automatically in the middle):
   List - A | List - B
   1. Item 1 | (a) Matching choice in shuffled order
   2. Item 2 | (b) Matching choice in shuffled order
   3. Item 3 | (c) Matching choice in shuffled order
   4. Item 4 | (d) Matching choice in shuffled order
7. Data Tables, Observation Tables & Fill-in-the-Table Questions:
   - Use pipe "|" rows with the column headers on the first table row (DO NOT output Markdown |---|---| separator lines).
   - For open answer columns with empty right cells, end rows cleanly with " | " (e.g. "Concave mirror | ").
   - For fill-in table cells, write "_____" inside blank cells (e.g. "1. Beyond $2F_1$ | _____ | _____ | Real and inverted").
   - Keep any "(Note: ...)" line and sub-questions "(i)", "(ii)", "(iii)", "(iv)" immediately after the table inside the SAME question block!
8. Descriptive 2M / 4M / 8M questions:
   - End the question text (or sub-part) with [MARKS:2], [MARKS:4], or [MARKS:8].
   - For internal choice questions (especially 4M or 8M), put "[OR]" on its own line between the (a) and (b) alternatives:
     ${questionStartNumber}. (a) Explain ... [MARKS:8]
     [OR]
     (b) Describe ... [MARKS:8]${languageRule}${svgDiagramRule}`;

    let fullPaperSchemaPrompt = '';
    let maxTokens = 16384;

    if (mode === 'plan-blueprint') {
      maxTokens = 4096;
      const explicitMarks = totalMarks && /^\d+$/.test(String(totalMarks).trim()) ? String(totalMarks).trim() : '';
      fullPaperSchemaPrompt = `You are an expert Indian School Examination Controller. Plan ONLY the section-wise Blueprint (do NOT write questions yet) so sections can be generated cleanly.
Subject: ${subject}
Class: ${examClass || 'School Level'}
Requested Total Marks: ${explicitMarks ? `${explicitMarks} Marks` : 'Flexible (match the teacher instruction below without forcing 80M/100M)'}
Paper Language / Medium: ${paperLanguage}
Teacher Instruction / Topics / Requested Types:
${promptText || 'Create a concise, flexible custom question paper matching selected question types.'}

${languageRule}

CRITICAL RULE: Follow the PRIMARY TEACHER INSTRUCTIONS strictly above everything else. If the teacher specifies exact question types, counts, or sections (e.g. "only 5 short questions" or "only MCQs"), create ONLY those sections and IGNORE Default Fallback Types! ${
        explicitMarks
          ? `If no explicit question count was given per section, ensure (attemptCount * marksPerQuestion) sums to ${explicitMarks} Marks.`
          : 'Do NOT artificially inflate the paper to 80 or 100 marks or invent unwanted extra sections.'
      }
Keep total sections concise and clean.
SECTION NAMING RULE: Name sections cleanly using capital letters ONLY like "SECTION - A", "SECTION - B", "SECTION - C", "SECTION - D", WITHOUT adding descriptive words in brackets like "(MCQs)" or "(VERY SHORT ANSWER)".
Do NOT start section instructions with "Note:" — write clean instruction sentences directly (and write the section "instructions" and "examName" in Telugu or Hindi Unicode when Paper Language is Telugu Medium or Hindi Medium!).
Allowed sectionType values: "MCQ", "ASSERTION_REASON", "FILL_BLANKS", "MATCH", "VSA_2M", "SA_4M", "LA_8M", "DIAGRAM", "MIXED".
ALWAYS set layout to "1-col" for EVERY section so all questions appear cleanly one by one vertically (never side-by-side).

Return ONLY raw JSON (no markdown fences):
{
  "examName": "EXAMINATION TITLE",
  "examClass": "${examClass || '10th Class'}",
  "examSubject": "${subject || 'General'}",
  "maxMarks": "${explicitMarks || '20'}",
  "time": "${explicitMarks && Number(explicitMarks) >= 75 ? '3 Hours' : explicitMarks && Number(explicitMarks) >= 40 ? '2 Hours' : '1 Hour'}",
  "instructions": "All questions are compulsory unless internal choice is given.\\nMarks allotted to each question are indicated on the right.",
  "blueprint": [
    {
      "name": "SECTION - A",
      "sectionType": "MCQ",
      "instructions": "Choose the correct option. Each question carries 1 Mark.",
      "marksPerQuestion": "1",
      "totalQuestions": "10",
      "attemptCount": "10",
      "layout": "1-col",
      "numberingMode": "restart",
      "marksMode": "uniform",
      "focusTopics": "Specific chapters/topics or diagram focus for this section"
    }
  ]
}`;
    } else if (mode === 'active-section' && activeSection) {
      maxTokens = 8192;
      fullPaperSchemaPrompt = verbatimOnly
        ? `You are an exact exam question formatter. The teacher already pasted/provided their EXACT questions below.
Preserve ONLY the exact questions given by the teacher word-for-word, numbered starting at ${questionStartNumber}.
STRICT VERBATIM RULES:
1. NEVER enhance, rewrite, expand, paraphrase, or lengthen ANY question.
2. NEVER add extra sub-questions like (A)/(B)/(C)/(D) or (a)/(b)/(c)/(d) if not in the teacher's text.
3. NEVER invent additional questions beyond what the teacher provided.
4. NEVER generate or add [SVG]...[/SVG] diagrams or [DIAGRAM_NOTE: ...]. Only keep the exact questions, formatting math with $...$ and tables with "|" cleanly.

Target Section Blueprint: ${JSON.stringify(activeSection)}
Start Numbering At: ${questionStartNumber}
Teacher Exact Questions:
${promptText || ''}

${formattingRules}

Return ONLY raw JSON (no markdown fences) matching this exact object:
{
  "content": "EXACT teacher questions formatted cleanly starting at ${questionStartNumber}",
  "answerKey": "Brief answer key"
}`
        : `You are an expert Indian School Exam Paper Setter. Generate ALL questions ONLY for the single section specified below.
Subject: ${subject}
Class: ${examClass || 'School Level'}
Target Section Blueprint: ${JSON.stringify(activeSection)}
Start Numbering At: ${questionStartNumber}
Teacher Instructions / Syllabus / Source Text:
${promptText || 'Generate standard exam questions matching the section type and marks.'}

STRICT COMPLETENESS RULE: You MUST write EVERY SINGLE question requested in Target Section ("totalQuestions": ${activeSection.totalQuestions || '5'}), numbered cleanly starting at ${questionStartNumber}. NEVER stop early or write "etc."!

${formattingRules}

Return ONLY raw JSON (no markdown fences) matching this exact object:
{
  "content": "ALL numbered questions string for this section following all formatting rules above",
  "answerKey": "Concise answer key / brief marking points for EVERY question in this section"
}`;
    } else if (mode === 'targeted-questions' && activeSection) {
      maxTokens = 4096;
      const requestedNums: number[] =
        Array.isArray(targetQuestionNumbers) && targetQuestionNumbers.length > 0
          ? targetQuestionNumbers
              .map((n: any) => Number(n))
              .filter((n: number) => Number.isFinite(n) && n > 0)
          : [Number(questionStartNumber) || 1];
      const countReq = requestedNums.length;
      fullPaperSchemaPrompt = `You are an expert Indian School Exam Paper Setter.
STRICT SINGLE-TARGET RULE: The teacher wants you to generate ONLY ${countReq} specific question(s) — Question Number(s): ${requestedNums.join(', ')} — inside the single section below.
NEVER generate a whole question paper, NEVER generate other sections, and NEVER generate any questions outside [${requestedNums.join(', ')}].

Subject: ${subject}
Class: ${examClass || 'School Level'}
Paper Language / Medium: ${paperLanguage}
Target Section Info: ${JSON.stringify(activeSection)}
${existingQuestionsContext ? `Existing Questions Already In This Section (do NOT repeat them):\n${existingQuestionsContext}` : ''}

Teacher Request (may be English, Telugu/Tenglish, or Hindi):
${promptText || `Generate ${countReq} high-quality question(s) matching ${activeSection.sectionType || 'MIXED'} (${activeSection.marksPerQuestion || '1'} Mark(s) each).`}

${formattingRules}

STRICT OUTPUT RULES:
1. Return EXACTLY ${countReq} item(s) in "questions", one for each requested questionNumber: ${requestedNums.join(', ')}.
2. Each "block" MUST start with "<questionNumber>. " matching its exact questionNumber and follow the section format (MCQs with (A)-(D), Assertion & Reason, Fill in the Blanks, Match pipe table, or descriptive with [MARKS:${activeSection.marksPerQuestion || '1'}]).
3. Do NOT repeat existing questions shown above.

Return ONLY raw JSON (no markdown fences):
{
  "questions": [
    {
      "questionNumber": ${requestedNums[0]},
      "block": "${requestedNums[0]}. ...",
      "answerKey": "${requestedNums[0]}. ..."
    }
  ]
}`;
    } else if (mode === 'regenerate-question') {
      maxTokens = 4096;
      fullPaperSchemaPrompt = `You are an expert Indian School Exam Paper Setter. Replace ONLY the single question below with a brand-new, high-quality alternative question of the exact same marks, syllabus level, and question type.
Subject: ${subject}
Class: ${examClass || 'School Level'}
Section Info: ${JSON.stringify(activeSection || {})}
Current Question To Replace:
${currentQuestion}

Teacher Modification Request (if any):
${promptText || 'Give a fresh alternative question of equal marks and good academic quality.'}

${formattingRules}

Return ONLY raw JSON (no markdown fences):
{
  "newQuestion": "Replacement single question block keeping the same question number and [MARKS:X] badge (include [SVG]...[/SVG] if diagram helps)",
  "newAnswerKey": "1-line answer / marking scheme for this new question"
}`;
    } else if (mode === 'ai-edit-paper') {
      maxTokens = 16384;
      fullPaperSchemaPrompt = `You are an expert AI Question Paper Editor. The teacher wants to modify their existing question paper using natural language instructions.
Subject: ${subject}
Class: ${examClass || 'School Level'}
Paper Language / Medium: ${paperLanguage}
Teacher Command:
${promptText}

Current Paper Sections JSON:
${JSON.stringify(currentSections)}

RULES:
1. Apply ONLY the teacher's requested change cleanly across the affected section(s), preserving untouched questions verbatim (preserving Telugu/Hindi Unicode accurately).
2. Follow all formatting rules ($...$, (A)-(D), _____, | match tables, [OR], [MARKS:X], and [SVG]...[/SVG] for printable black-and-white diagrams).${languageRule}

Return ONLY raw JSON (no markdown fences):
{
  "sections": [ ...complete updated sections array preserving ids where unchanged... ],
  "answerKey": "Updated complete concise answer key",
  "summary": "Short 1-sentence summary of what was changed"
}`;
    } else if (mode === 'generate-latex') {
      fullPaperSchemaPrompt = `You are an expert Indian School & Board Exam LaTeX Typesetter.
Create a COMPLETE, publication-grade ${totalMarks || '80'}-Mark question paper in clean LaTeX code based on the teacher's prompt, copied text, or uploaded PDF/Image below.
Subject: ${subject}
Class: ${examClass || 'School Level'}
Target Total Marks: ${totalMarks || '80'}

Teacher Prompt / Copied Text / Source Content:
${promptText || 'Create a complete balanced examination paper.'}

STRICT RULES FOR latexCode:
1. Return a COMPLETE, ready-to-render LaTeX document starting with \\documentclass[12pt]{article}, \\usepackage{amsmath, amssymb}, \\begin{document} ... and ending with \\end{document}.
2. Use \\section*{SECTION - A : ... \\hfill [X Marks]} for each section.
3. Wrap questions inside \\begin{enumerate} ... \\item ... \\end{enumerate}. Put \\hfill [1 Mark] / \\hfill [2 Marks] / \\hfill [4 Marks] / \\hfill [8 Marks] at the end of each \\item!
4. For MCQs use a nested \\begin{enumerate} with 4 \\item options inside it.
5. For Assertion & Reason use: \\item Assertion (A): ... \\\\ Reason (R): ... \\hfill [1 Mark] followed by nested 4 options.
6. For Fill in the Blanks use \\underline{\\hspace{2.5cm}}.
7. For Match the Following use \\begin{tabular}{|l|l|} \\hline Column A & Column B \\\\ \\hline ... \\end{tabular}.
8. For Internal Choice questions put: \\item (a) ... \\\\ [OR] \\\\ (b) ... \\hfill [8 Marks].
9. Wrap ALL math/chemistry formulas in $...$ or $$...$$.
10. NEVER stop at 1 or 2 sample questions! Write EVERY SINGLE question so the paper marks sum to ${totalMarks || '80'} Marks!

Return ONLY raw JSON (no markdown fences):
{
  "examName": "EXAMINATION TITLE",
  "examClass": "${examClass || ''}",
  "examSubject": "${subject || 'General'}",
  "maxMarks": "${totalMarks || '80'}",
  "time": "${Number(totalMarks) >= 75 ? '3 Hours' : '2 Hours'}",
  "instructions": "All questions are compulsory unless internal choice is given.\\nMarks allotted to each question are indicated on the right.\\nDraw neat and labelled diagrams wherever necessary.",
  "latexCode": "Full valid LaTeX document string here",
  "answerKey": "Concise Answer Key / Marking Scheme for all sections"
}`;
    } else if (mode === 'parse-pasted-paper') {
      fullPaperSchemaPrompt = `You are a STRICT ZERO-ADDITION EXACT TRANSCRIBER. The teacher uploaded screenshot(s), PDF(s), or pasted text/LaTeX below.
ULTRA-STRICT VERBATIM FIDELITY RULE (ZERO ADDITIONS, ZERO REWRITES):
- Transcribe ONLY the exact questions visibly present across the uploaded image(s)/PDF/text — WORD-FOR-WORD!
- DO NOT add EVEN A SINGLE EXTRA WORD, intro/outro text, explanation, hint, "(Note:...)", sub-question (i)/(ii)/(a)/(b)/(A)-(D), or "Draw a diagram" unless it is LITERALLY written in the uploaded image(s)/text!
- Ignore generic teacher instructions like "create a question paper" or "make paper" — treat the attached image(s)/PDF(s) as the ONLY source of questions and extract ONLY what is visible inside them!
- NEVER append [MARKS:X] badges or invent marks unless marks are explicitly printed on that question in the uploaded image(s)/text.
- NEVER invent new questions to pad to 80M or 100M! If the uploaded images contain 3, 5, or 8 questions, output ONLY those exact 3, 5, or 8 questions in the same sequence (#1 -> #2 -> #3).
- NEVER generate or insert [SVG]...[/SVG] diagrams or [DIAGRAM_NOTE: ...].
- If section headings (like "SECTION - A") are NOT visible in the source, place all extracted questions inside ONE clean section named "SECTION - A" (sectionType: "MIXED", instructions: "Answer the following questions.") without inventing artificial section splits.
- Preserve printed question numbering cleanly (or sequential numbering if unnumbered), formatting math cleanly inside $...$ / $$...$$.
CRITICAL TABLE EXTRACTION RULE FOR UPLOADED IMAGES/PDFs:
- Reproduce every printed/handwritten table verbatim using pipe "|" rows (headers on row 1, NO Markdown |---|---| separator line).
- If the right-hand cells of a 2-column table are blank/empty for students to fill in (e.g. "Lens / mirror | Object to be placed at" followed by "Concave mirror | "), keep every row as "Concave mirror | ".
- If a multi-column fill-in table has underlined blanks (including rows numbered "1. Beyond 2F1 | _____ | _____ | Real and inverted"), keep ALL rows with "|" inside that single parent question block without splitting rows 1..4 into new questions!
- If an observation table is followed by "(Note: ...)" and sub-questions (i), (ii), (iii), (iv), keep them together inside that same parent question.
Subject: ${subject}
Class: ${examClass || 'School Level'}

Teacher Note / Copied Text:
${promptText || '(Extract exact questions from attached files with zero extra words.)'}

${formattingRules}

Return ONLY raw JSON (no markdown fences) matching:
{
  "examName": "Extracted exam title if clearly printed, else empty string",
  "examClass": "${examClass || ''}",
  "examSubject": "${subject || 'General'}",
  "maxMarks": "Extracted total marks ONLY if explicitly printed, else empty string",
  "time": "Extracted time ONLY if explicitly printed, else empty string",
  "instructions": "Extracted instructions ONLY if printed, else empty string",
  "sections": [
    {
      "name": "SECTION - A",
      "sectionType": "MCQ | ASSERTION_REASON | FILL_BLANKS | MATCH | VSA_2M | SA_4M | LA_8M | DIAGRAM | MIXED",
      "instructions": "Section instructions",
      "marksPerQuestion": "1",
      "totalQuestions": "exact count extracted",
      "attemptCount": "exact count extracted",
      "layout": "1-col",
      "numberingMode": "restart or continue",
      "marksMode": "uniform",
      "content": "Exact extracted questions separated by blank lines"
    }
  ],
  "answerKey": ""
}`;
    } else {
      fullPaperSchemaPrompt = `You are an expert Indian School & Board Exam Paper Setter. Build a COMPLETE, ready-to-print multi-section question paper in ONE SHOT for ${totalMarks || '80'} Marks.
Subject: ${subject}
Class: ${examClass || 'School Level'}
Target Total Marks: ${totalMarks || '80'}
${Array.isArray(sectionsBlueprint) && sectionsBlueprint.length > 0
  ? `USE THIS EXACT SECTION BLUEPRINT (you MUST fill EVERY section with ALL its requested totalQuestions):\n${JSON.stringify(sectionsBlueprint)}`
  : `Design an authentic ${totalMarks || '80'}-Mark Indian School Paper using a balanced mix of sections (MCQs, Assertion & Reason, Fill in the Blanks, Match the Following, 2M Very Short, 4M Short/Diagram-based, and 8M Long Answer with [OR] internal choices) whose attemptable marks sum EXACTLY to ${totalMarks || '80'} Marks.`}

Teacher Request / Syllabus / Chapters / Rough Pattern:
${promptText || 'Create a complete model examination paper covering core syllabus chapters.'}

STRICT COMPLETENESS RULES:
1. NEVER write only 1 or 2 sample questions! If a section has totalQuestions = 10 or 16 or 20, you MUST output ALL 10, 16, or 20 complete questions in "content".
2. Ensure sum of (attemptCount * marksPerQuestion) across all sections equals ${totalMarks || '80'} Marks!
3. Keep "answerKey" concise (option letters for MCQs, 1-line key points for 2M/4M/8M) so you have maximum space to write ALL complete questions.

${formattingRules}

Allowed sectionType values: "MCQ", "ASSERTION_REASON", "FILL_BLANKS", "MATCH", "VSA_2M", "SA_4M", "LA_8M", "DIAGRAM", "MIXED".
Use layout "1-col" for ALL sections so questions appear cleanly one by one vertically (never side-by-side).

Return ONLY raw JSON (no markdown fences) matching this exact structure:
{
  "examName": "EXAMINATION TITLE",
  "examClass": "${examClass || ''}",
  "examSubject": "${subject || 'General'}",
  "maxMarks": "${totalMarks || '80'}",
  "time": "${Number(totalMarks) >= 75 ? '3 Hours' : '2 Hours'}",
  "instructions": "All questions are compulsory unless internal choice is given.\\nMarks allotted to each question are indicated on the right.\\nDraw neat and labelled diagrams wherever necessary.",
  "sections": [
    {
      "name": "SECTION - A (MULTIPLE CHOICE QUESTIONS)",
      "sectionType": "MCQ",
      "instructions": "Choose the correct option.",
      "marksPerQuestion": "1",
      "totalQuestions": "10",
      "attemptCount": "10",
      "layout": "1-col",
      "numberingMode": "restart",
      "marksMode": "uniform",
      "content": "1. ...\\n(A) ...\\n(B) ...\\n(C) ...\\n(D) ..."
    }
  ],
  "answerKey": "SECTION - A: 1-(A), 2-(C)...\\nSECTION - B: 1. Key points..."
}`;
    }

    const responseText = await invokeAcademicLLM({
      provider,
      apiKey,
      prompt: fullPaperSchemaPrompt,
      imageBase64,
      imageMimeType,
      attachments,
      maxTokens,
    });

    const cleaned = responseText.replace(/```json\n?|```/gi, '').trim();
    const parsed = JSON.parse(cleaned);
    return res.status(200).json(parsed);
  } catch (error: any) {
    console.error('generateAcademicPaperWithGemini error:', error);
    return res.status(500).json({
      message: error.response?.data?.error?.message || error.message || 'Failed to generate paper.',
    });
  }
};
