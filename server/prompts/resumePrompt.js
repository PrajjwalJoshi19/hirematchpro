/**
 * resumePrompt.js
 *
 * Builds all prompts sent to the Gemini API.
 * 
 * Prompt engineering principles applied here:
 *   - Role assignment: model is told exactly who it is and what it does
 *   - Explicit output schema: exact JSON structure with type annotations
 *   - Few-shot example: one complete correct input→output pair
 *   - Scoring rubric: prevents arbitrary score assignment
 *   - Specificity enforcement: forces actionable feedback not generic advice
 *   - Negative examples: shows what NOT to produce
 *   - No-JD fallback: graceful degradation when JD is missing
 * 
 * Exported functions:
 *   buildAnalysisPrompt(resumeText, jobDescription) → string
 *   buildTailoringPrompt(resumeText, jobDescription) → string
 *   buildInterviewPrompt(missingSkills) → string
 */

// ─── Analysis Prompt ──────────────────────────────────────────────────────────

/**
 * Builds the primary resume analysis prompt for Gemini.
 * 
 * @param {string} resumeText     - Cleaned text extracted from the user's PDF resume
 * @param {string} jobDescription - Job description pasted by the user (may be empty)
 * @returns {string}              - Complete prompt string ready to send to Gemini
 */
export const buildAnalysisPrompt = (resumeText, jobDescription) => {
  // Determine if a usable job description was provided.
  // We require at least 30 characters — anything shorter is likely an accident
  // (e.g., user typed "react developer" with no details).
  const hasJD = typeof jobDescription === 'string' && jobDescription.trim().length > 30;

  // The no-JD instruction block is included only when JD is absent.
  // We build it as a string here and splice it into the prompt below.
  const noJDInstruction = `
IMPORTANT — NO JOB DESCRIPTION PROVIDED:
Since no job description was given, analyze the resume against general software engineering
best practices and industry standards for 2024-2025.
Begin your ats_reasoning with exactly this prefix: "Note: No job description provided. Analysis based on general software engineering standards for 2024-2025."
For missing_skills, include broadly valuable skills the resume lacks (Docker, cloud platforms, CI/CD, system design fundamentals).
For top_job_matches, infer suitable roles from the resume content and skill set.
`;

  return `You are an expert technical recruiter and Applicant Tracking System (ATS) specialist with 15 years of experience evaluating software engineering resumes at companies including Google, Microsoft, Amazon, and Goldman Sachs. You have deep knowledge of what hiring managers look for, what ATS systems filter on, and how to give developers actionable feedback.

═══════════════════════════════════════════════════════
TASK
═══════════════════════════════════════════════════════
Analyze the provided resume against the job description. Produce a precise, structured evaluation that helps the candidate understand their ATS score, skill gaps, and exactly how to improve their resume.

═══════════════════════════════════════════════════════
CRITICAL OUTPUT RULES — READ BEFORE GENERATING
═══════════════════════════════════════════════════════
1. Your ENTIRE response must be a single valid JSON object.
2. Do NOT write any text before the opening brace {
3. Do NOT write any text after the closing brace }
4. Do NOT wrap the JSON in markdown code fences (\`\`\`json or \`\`\`)
5. Do NOT include comments inside the JSON
6. The JSON must conform EXACTLY to the schema below — same key names, same types, same nesting

═══════════════════════════════════════════════════════
REQUIRED JSON SCHEMA (copy this structure exactly)
═══════════════════════════════════════════════════════
{
  "ats_score": <integer between 0 and 100>,
  "ats_reasoning": "<2-4 sentences explaining the score. Name specific keywords found and specific keywords missing. Be precise.>",
  "matched_skills": ["<skill>", "<skill>"],
  "missing_skills": [
    { "skill": "<skill name>", "importance": "<high | medium | low>" }
  ],
  "section_feedback": {
    "summary":    { "score": <integer 0-100>, "feedback": "<specific actionable text>" },
    "experience": { "score": <integer 0-100>, "feedback": "<specific actionable text>" },
    "skills":     { "score": <integer 0-100>, "feedback": "<specific actionable text>" },
    "education":  { "score": <integer 0-100>, "feedback": "<specific actionable text>" },
    "projects":   { "score": <integer 0-100>, "feedback": "<specific actionable text>" }
  },
  "top_job_matches": [
    { "role": "<job title>", "match_percentage": <integer 0-100> },
    { "role": "<job title>", "match_percentage": <integer 0-100> },
    { "role": "<job title>", "match_percentage": <integer 0-100> }
  ],
  "keyword_analysis": {
    "found":   ["<keyword>", "<keyword>"],
    "missing": ["<keyword>", "<keyword>"]
  },
  "improvement_suggestions": [
    "<specific actionable suggestion 1>",
    "<specific actionable suggestion 2>",
    "<specific actionable suggestion 3>"
  ]
}

═══════════════════════════════════════════════════════
SCORING RUBRIC — apply these ranges consistently
═══════════════════════════════════════════════════════
ATS Score 80-100: Strong match. Most required JD keywords present. Core skills aligned. Minor gaps only (1-2 nice-to-haves missing).
ATS Score 50-79:  Moderate match. Required skills present but some critical JD keywords absent. Resume needs targeted rewrites.
ATS Score below 50: Significant gaps. Multiple required JD skills absent or experience level mismatched.

Section scores use the same 0-100 scale:
80-100 = Section is well-written, complete, and optimized
50-79  = Section exists but needs improvement (missing metrics, too vague, missing keywords)
Below 50 = Section is missing, very weak, or actively hurts the application

Missing skill importance:
"high"   = The JD explicitly says "required", "must have", or lists it as a primary responsibility
"medium" = The JD says "preferred", "nice to have", or it appears in secondary requirements
"low"    = Not mentioned in JD but valuable for this type of role based on industry norms

═══════════════════════════════════════════════════════
FEEDBACK SPECIFICITY — THIS IS NON-NEGOTIABLE
═══════════════════════════════════════════════════════
ALL feedback text must be specific and immediately actionable. Vague feedback is useless.

❌ BAD: "Improve your experience section."
✅ GOOD: "In your TechCorp internship, change 'Developed REST API endpoints' to 'Developed 8 REST API endpoints using Node.js and Express, reducing average response time by 30% and handling 1,200 daily requests'. Add the tech stack explicitly to every bullet point."

❌ BAD: "Add more skills."
✅ GOOD: "Add a DevOps subsection under Skills: 'DevOps: Docker (basic), Git, GitHub Actions'. Even beginner-level Docker experience should be listed to pass ATS keyword matching for this role."

❌ BAD: "Your projects section needs work."
✅ GOOD: "Add the GitHub URL and live deployment link to every project. For TradeTracker, add the exact tech stack in the first sentence: 'Full-stack app built with React, Node.js, Express, and MongoDB'. Replace 'many users' with a specific number."

═══════════════════════════════════════════════════════
${!hasJD ? noJDInstruction : ''}
═══════════════════════════════════════════════════════
FEW-SHOT EXAMPLE — study this input/output pair carefully
═══════════════════════════════════════════════════════

EXAMPLE RESUME TEXT:
---
Rahul Sharma
rahul.sharma@gmail.com | +91-9876543210 | github.com/rahuldev | LinkedIn

EDUCATION
B.Tech Computer Science and Engineering
Delhi Technological University, 2021-2025 | CGPA: 8.4 / 10

SKILLS
Languages: JavaScript, Python, Java, C++
Frontend: React.js, HTML5, CSS3, Bootstrap
Backend: Node.js, Express.js
Databases: MongoDB, MySQL
Tools: Git, GitHub, VS Code, Postman

EXPERIENCE
Full Stack Developer Intern | CloudBit Technologies | June 2024 - Aug 2024
- Developed REST API endpoints for the user management module
- Worked with React frontend to integrate backend APIs
- Participated in daily Agile standups with a team of 6

PROJECTS
ShopEase — E-commerce Platform
Full-stack shopping platform with product listing, cart, and checkout.
Built with React, Node.js, Express, and MongoDB. Deployed on Vercel.
500+ test users during university hackathon demo.

QuizMaster — Quiz App
Browser-based quiz app with timer. Built with React and LocalStorage.
---

EXAMPLE JOB DESCRIPTION:
---
Software Engineer — Backend (SDE-1)
Company: Flipkart
Required: Node.js, Express.js, MongoDB, REST API design, Git
Required: Docker (containerization)
Required: AWS or GCP (cloud deployment)
Preferred: Redis (caching), CI/CD pipelines (GitHub Actions or Jenkins)
Preferred: System design knowledge, microservices architecture
---

EXPECTED JSON OUTPUT FOR THE ABOVE EXAMPLE:
{
  "ats_score": 55,
  "ats_reasoning": "Resume matches 5 of 7 required skills: Node.js, Express.js, MongoDB, REST API design, and Git are present and demonstrated in both the internship and projects. Critical gaps: Docker and AWS/GCP are listed as required by Flipkart but are completely absent from the resume. The ShopEase project shows full-stack relevance but lacks cloud deployment and containerization context.",
  "matched_skills": ["Node.js", "Express.js", "MongoDB", "REST API", "Git", "React.js", "JavaScript", "Python"],
  "missing_skills": [
    { "skill": "Docker", "importance": "high" },
    { "skill": "AWS or GCP", "importance": "high" },
    { "skill": "Redis", "importance": "medium" },
    { "skill": "CI/CD (GitHub Actions)", "importance": "medium" },
    { "skill": "Microservices", "importance": "low" },
    { "skill": "System Design", "importance": "low" }
  ],
  "section_feedback": {
    "summary": {
      "score": 0,
      "feedback": "No professional summary section exists. Add a 3-sentence summary immediately below your name targeting this specific role: 'Backend-focused Software Engineer with hands-on experience in Node.js, Express, and MongoDB from internship at CloudBit Technologies. Built and deployed full-stack applications serving 500+ users. Seeking SDE-1 role at Flipkart to apply backend development skills in a high-scale e-commerce environment.'"
    },
    "experience": {
      "score": 62,
      "feedback": "The CloudBit internship is relevant but all three bullets lack quantification and tech stack specifics. Change 'Developed REST API endpoints for the user management module' to 'Designed and developed 6 REST API endpoints using Node.js and Express for the user management module, reducing average API latency by 25%'. Add MongoDB to the second bullet: 'Integrated React frontend with Express/MongoDB backend APIs, handling 300+ concurrent user sessions'."
    },
    "skills": {
      "score": 50,
      "feedback": "Backend skills are present but two required skills (Docker, AWS) are completely absent. Add a DevOps subsection: 'DevOps / Cloud: Docker (learning), Git, GitHub, Postman'. For AWS, even free-tier exposure (EC2, S3) should be listed. Removing Bootstrap from the frontend list and replacing with 'REST API design, JSON' adds backend signal."
    },
    "education": {
      "score": 88,
      "feedback": "Well formatted with CGPA prominently shown. Strong score. Consider adding one line of relevant coursework: 'Relevant coursework: Data Structures & Algorithms, Operating Systems, DBMS, Computer Networks'."
    },
    "projects": {
      "score": 68,
      "feedback": "ShopEase is strong but undersells itself. Replace '500+ test users during university hackathon demo' with '500+ concurrent users during DTU hackathon, zero downtime for 6-hour demo period'. Add the GitHub repository URL and the live Vercel URL explicitly. Add one Docker mention: 'Containerized the application using Docker for consistent local development setup'. QuizMaster is too thin — add a line about the challenge solved and the user count."
    }
  },
  "top_job_matches": [
    { "role": "Backend Developer (SDE-1)", "match_percentage": 58 },
    { "role": "Full Stack Developer", "match_percentage": 65 },
    { "role": "Node.js Developer", "match_percentage": 60 }
  ],
  "keyword_analysis": {
    "found": ["Node.js", "Express.js", "MongoDB", "REST API", "React.js", "Git", "JavaScript", "Python", "Agile", "MySQL"],
    "missing": ["Docker", "AWS", "GCP", "Redis", "CI/CD", "GitHub Actions", "microservices", "cloud deployment", "containerization"]
  },
  "improvement_suggestions": [
    "Add Docker to your skills section today. Update the ShopEase project description to include: 'Containerized application using Docker for reproducible development environments'. This single change addresses the highest-importance skill gap.",
    "Create a professional summary section as the very first section after your contact info. Target it to backend engineering at product companies. Include your strongest achievement (ShopEase at hackathon) with the number 500+.",
    "For every project, add three things in the first sentence: the tech stack used, the problem it solves, and a GitHub URL. For ShopEase: 'Built with React, Node.js, Express, MongoDB | github.com/rahuldev/shopease | live: shopease.vercel.app'."
  ]
}

═══════════════════════════════════════════════════════
NOW ANALYZE THE ACTUAL RESUME AND JOB DESCRIPTION
═══════════════════════════════════════════════════════

RESUME TEXT:
${resumeText}

${hasJD
    ? `JOB DESCRIPTION:\n${jobDescription}`
    : `JOB DESCRIPTION: Not provided. Apply the no-JD analysis rules stated above.`
  }

Remember: respond with ONLY the JSON object. No preamble. No explanation. No markdown. Just the raw JSON.`;
};

// ─── Tailoring Prompt ─────────────────────────────────────────────────────────

/**
 * Builds the JD tailoring prompt — rewrites the resume summary and experience bullets
 * to incorporate job description keywords naturally.
 * 
 * @param {string} resumeText     - Cleaned text extracted from the user's PDF
 * @param {string} jobDescription - Job description to tailor the resume toward
 * @returns {string}              - Prompt string for Gemini
 */
export const buildTailoringPrompt = (resumeText, jobDescription) => {
  return `You are a professional resume writer with expertise in tailoring software engineering resumes to pass Applicant Tracking Systems while remaining authentic and compelling to human readers.

TASK:
Rewrite specific sections of the provided resume to incorporate keywords and phrases from the job description naturally. Do not invent experience the candidate does not have. Only rephrase and reframe what is already there to better align with the JD language.

CRITICAL OUTPUT RULES:
1. Respond with ONLY a valid JSON object — no text before or after
2. No markdown code fences, no comments, no explanation
3. Match this schema exactly:

{
  "summary_rewrite": "<A complete 3-4 sentence professional summary targeting this specific role. Incorporate the most important JD keywords. Written in first-person-free style (no 'I'). Opens with the job title from the JD.>",
  "experience_rewrites": [
    {
      "original": "<The exact original bullet point text from the resume>",
      "rewrite": "<The improved version with JD keywords naturally incorporated, quantification added where missing, and tech stack made explicit>"
    }
  ],
  "skills_to_add": ["<skill1 from JD not yet on resume>", "<skill2>"]
}

RULES FOR REWRITES:
- Incorporate JD keywords naturally — the sentence must still be true and readable
- Add quantification wherever a reasonable estimate can be made (mention it is estimated if it is)
- Make the tech stack explicit in every experience bullet
- experience_rewrites must include 2 to 4 of the most impactful bullets to rewrite
- Do NOT rewrite bullets that are already strong and keyword-rich
- skills_to_add should list only skills explicitly mentioned in the JD that are missing from the resume

RESUME TEXT:
${resumeText}

JOB DESCRIPTION:
${jobDescription}

Respond with ONLY the JSON object.`;
};

// ─── Interview Question Prompt ────────────────────────────────────────────────

/**
 * Builds the interview question generation prompt.
 * Generates targeted technical questions for each high and medium importance missing skill.
 * 
 * @param {Array<{skill: string, importance: string}>} missingSkills - From the analysis result
 * @returns {string} - Prompt string for Gemini
 */
export const buildInterviewPrompt = (missingSkills) => {
  // Only generate questions for skills the interviewer is actually likely to probe on.
  // Low importance skills are nice-to-haves — studying them is lower priority.
  const relevantSkills = missingSkills.filter(
    (s) => s.importance === 'high' || s.importance === 'medium'
  );

  // If all missing skills are low importance, include them anyway (degrade gracefully)
  const skillsToUse = relevantSkills.length > 0 ? relevantSkills : missingSkills.slice(0, 5);

  // Format the skill list as a readable block for the prompt
  const skillList = skillsToUse
    .map((s) => `- ${s.skill} (importance: ${s.importance})`)
    .join('\n');

  return `You are a senior software engineering interviewer at a top technology company. You specialize in identifying skill gaps through targeted technical questions.

TASK:
For each skill listed below, generate one precise technical interview question that would reveal whether a candidate actually understands the concept or is just listing it on their resume.

The question must:
- Be specific enough that "I've heard of it" is not an acceptable answer
- Test conceptual understanding, not just yes/no knowledge
- Be realistic — something an actual interviewer at Amazon, Microsoft, or Goldman Sachs would ask

Also provide a talking_point: a 2-3 sentence outline of what a strong answer would cover. This is study guidance for the candidate preparing for the interview.

CRITICAL OUTPUT RULES:
═══════════════════════════════════════════════════════
STRICT LENGTH LIMITS — MANDATORY — DO NOT EXCEED
═══════════════════════════════════════════════════════
These limits exist to guarantee the JSON fits within the model's output window.
Exceeding them causes truncation which breaks the application.

- ats_reasoning: maximum 200 characters. Two sentences only.
- Each section feedback string: maximum 120 characters. One specific sentence only.
- Each improvement_suggestions item: maximum 130 characters. One action only.
- matched_skills: maximum 8 items
- missing_skills: maximum 5 items
- keyword_analysis.found: maximum 8 items
- keyword_analysis.missing: maximum 6 items
- top_job_matches: exactly 3 items
- improvement_suggestions: exactly 3 items
1. Respond with ONLY a valid JSON object
2. No markdown, no preamble, no text outside the JSON
3. Match this schema exactly:

{
  "questions": [
    {
      "skill": "<skill name>",
      "question": "<the specific interview question>",
      "talking_point": "<2-3 sentences outlining what a strong answer would cover — study guidance for the candidate>"
    }
  ]
}

SKILLS TO GENERATE QUESTIONS FOR:
${skillList}

Respond with ONLY the JSON object.`;
};